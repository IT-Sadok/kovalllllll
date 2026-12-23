using DroneBuilder.Domain.Entities.Components;

namespace DroneBuilder.Application.Features.Builds.Compatibility.Rules;

public class StackMountRule : ICompatibilityRule
{
    public IEnumerable<CompatibilityIssue> Check(BuildParts build)
    {
        List<(Guid Id, string Name, List<MountPattern> Mounts)> boards =
        [
            .. build.With<FlightControllerSpec>().Select(p => (p.Id, p.Name, p.Spec.MountPatterns)),
            .. build.With<EscSpec>().Select(p => (p.Id, p.Name, p.Spec.MountPatterns)),
            .. build.With<StackSpec>().Select(p => (p.Id, p.Name, p.Spec.MountPatterns))
        ];

        foreach (SpecPart<FrameSpec> frame in build.With<FrameSpec>())
        {
            foreach ((Guid id, string name, List<MountPattern> mounts) in boards)
            {
                if (!frame.Spec.FcMountPatterns.Intersect(mounts).Any())
                {
                    yield return new CompatibilityIssue(IssueSeverity.Error, "stack_mount",
                        $"{name} mounts on {SpecLabels.Of(mounts)}, but {frame.Name} takes {SpecLabels.Of(frame.Spec.FcMountPatterns)}.",
                        [id, frame.Id]);
                }
            }

            foreach (SpecPart<VideoTransmitterSpec> vtx in build.With<VideoTransmitterSpec>())
            {
                bool mountIsKnown = vtx.Spec.MountPatterns.Count > 0;
                if (mountIsKnown && !frame.Spec.FcMountPatterns.Intersect(vtx.Spec.MountPatterns).Any())
                {
                    yield return new CompatibilityIssue(IssueSeverity.Warning, "vtx_mount",
                        $"{vtx.Name} mounts on {SpecLabels.Of(vtx.Spec.MountPatterns)}, which {frame.Name} does not offer; it may need its own mount.",
                        [vtx.Id, frame.Id]);
                }
            }
        }

        foreach (SpecPart<FlightControllerSpec> fc in build.With<FlightControllerSpec>())
        {
            foreach (SpecPart<EscSpec> esc in build.With<EscSpec>())
            {
                if (!fc.Spec.MountPatterns.Intersect(esc.Spec.MountPatterns).Any())
                {
                    yield return new CompatibilityIssue(IssueSeverity.Warning, "fc_esc_mount_mismatch",
                        $"{fc.Name} ({SpecLabels.Of(fc.Spec.MountPatterns)}) and {esc.Name} ({SpecLabels.Of(esc.Spec.MountPatterns)}) will not stack together.",
                        [fc.Id, esc.Id]);
                }
            }
        }
    }
}
