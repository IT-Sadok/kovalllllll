using DroneBuilder.Domain.Entities.Components;

namespace DroneBuilder.Application.Features.Builds.Compatibility;

public static class SpecMatcher
{
    private static readonly HashSet<string> UncheckedFitCodes =
        ["motor_mount_unknown", "prop_hub_unknown", "radio_protocol_unknown", "radio_band_unknown", "antenna_purpose_unknown"];

    public static IReadOnlyList<string> Match(IReadOnlyList<BuildPart> build, BuildPart candidate)
    {
        List<BuildPart> others = build.Where(part => part.Category != candidate.Category).ToList();
        if (!CompatiblePartFilter.Fits(others, candidate) || HasUncheckedFit(others, candidate))
        {
            return [];
        }

        return Compare(new BuildParts(others), candidate.Spec!)
            .Where(comparison => comparison.Matches)
            .Select(comparison => comparison.Field)
            .ToList();
    }

    private static bool HasUncheckedFit(IReadOnlyList<BuildPart> others, BuildPart candidate)
        => CompatibilityChecker.Check(new BuildParts([.. others, candidate]))
            .Any(issue => UncheckedFitCodes.Contains(issue.Code) && issue.ProductIds.Contains(candidate.ProductId));

    private static IReadOnlyList<(string Field, bool Matches)> Compare(BuildParts build, ComponentSpec spec)
    {
        List<FrameSpec> frames = Specs<FrameSpec>(build);
        List<MotorSpec> motors = Specs<MotorSpec>(build);
        List<PropellerSpec> props = Specs<PropellerSpec>(build);
        List<BatterySpec> batteries = Specs<BatterySpec>(build);
        List<StackSpec> stacks = Specs<StackSpec>(build);
        List<EscSpec> escs = Specs<EscSpec>(build);
        List<VideoTransmitterSpec> transmitters = Specs<VideoTransmitterSpec>(build);
        List<MountPattern> boards =
        [
            .. stacks.SelectMany(s => s.MountPatterns),
            .. escs.SelectMany(e => e.MountPatterns),
            .. Specs<FlightControllerSpec>(build).SelectMany(f => f.MountPatterns)
        ];

        return spec switch
        {
            FrameSpec frame =>
            [
                ("maxPropSizeInch", props.Count > 0),
                ("motorMountPatterns", motors.Any(m => frame.MotorMountPatterns.Contains(m.MountPattern))),
                ("fcMountPatterns", boards.Any(frame.FcMountPatterns.Contains))
            ],
            MotorSpec motor =>
            [
                ("mountPattern", frames.Any(f => f.MotorMountPatterns.Contains(motor.MountPattern))),
                ("cells", batteries.Count > 0),
                ("shaftMm", motor.ShaftMm is not null && props.Any(p => p.HubSizesMm.Contains(motor.ShaftMm.Value)))
            ],
            PropellerSpec prop =>
            [
                ("diameterInch", frames.Count > 0),
                ("hubSizesMm", motors.Any(m => m.ShaftMm is not null && prop.HubSizesMm.Contains(m.ShaftMm.Value)))
            ],
            FlightControllerSpec => [("mountPatterns", frames.Count > 0), ("cells", batteries.Count > 0)],
            EscSpec esc =>
            [
                ("mountPatterns", frames.Count > 0),
                ("cells", batteries.Count > 0),
                ("batteryConnector", batteries.Any(b => b.Connector == esc.BatteryConnector))
            ],
            StackSpec stack =>
            [
                ("mountPatterns", frames.Count > 0),
                ("cells", batteries.Count > 0),
                ("batteryConnector", batteries.Any(b => b.Connector == stack.BatteryConnector))
            ],
            BatterySpec battery =>
            [
                ("cells", motors.Count > 0 || boards.Count > 0),
                ("connector", escs.Any(e => e.BatteryConnector == battery.Connector) ||
                              stacks.Any(s => s.BatteryConnector == battery.Connector))
            ],
            VideoTransmitterSpec vtx =>
            [
                ("videoSystem", Specs<CameraSpec>(build).Count > 0),
                ("antennaConnector", Specs<AntennaSpec>(build).Any(a => a.Connector == vtx.AntennaConnector)),
                ("mountPatterns", frames.Any(f => f.FcMountPatterns.Intersect(vtx.MountPatterns).Any()))
            ],
            CameraSpec camera =>
            [
                ("videoSystem", transmitters.Count > 0),
                ("widthMm", camera.WidthMm is not null && frames.Any(f => f.CameraWidthMm == camera.WidthMm))
            ],
            AntennaSpec antenna => [("connector", transmitters.Any(v => v.AntennaConnector == antenna.Connector))],
            ReceiverSpec => [("protocol", Specs<RadioSpec>(build).Count > 0), ("bands", Specs<RadioSpec>(build).Count > 0)],
            RadioSpec => [("protocol", Specs<ReceiverSpec>(build).Count > 0), ("bands", Specs<ReceiverSpec>(build).Count > 0)],
            _ => []
        };
    }

    private static List<TSpec> Specs<TSpec>(BuildParts build) where TSpec : ComponentSpec
        => build.With<TSpec>().Select(part => part.Spec).ToList();
}
