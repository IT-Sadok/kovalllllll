using DroneBuilder.Domain.Entities.Components;

namespace DroneBuilder.Application.Features.Builds.Compatibility;

public static class ConfirmedPartFilter
{
    // The only issue about two parts that says nothing about whether they fit.
    private const string WeightUnknownCode = "weight_unknown";

    public static IReadOnlyList<Guid> Filter(BuildPart part, IEnumerable<BuildPart> candidates)
        => candidates
            .Where(candidate => IsConfirmed(part, candidate))
            .Select(candidate => candidate.ProductId)
            .ToList();

    private static bool IsConfirmed(BuildPart part, BuildPart candidate)
    {
        if (part.Spec is null || candidate.Spec is null)
        {
            return false;
        }

        var pair = new BuildParts([part, candidate]);

        return !HasIssueBetween(part, candidate, pair) && SizesMatch(pair) && TransmitterMountIsKnown(pair);
    }

    private static bool HasIssueBetween(BuildPart part, BuildPart candidate, BuildParts pair)
        => CompatibilityChecker.Check(pair)
            .Any(issue => issue.Code != WeightUnknownCode &&
                          issue.ProductIds.Contains(part.ProductId) &&
                          issue.ProductIds.Contains(candidate.ProductId));

    private static bool SizesMatch(BuildParts pair)
    {
        List<decimal> propSizes =
        [
            .. pair.With<PropellerSpec>().Select(prop => prop.Spec.DiameterInch),
            .. pair.With<FrameSpec>().Select(frame => frame.Spec.MaxPropSizeInch)
        ];

        return pair.With<MotorSpec>().All(motor => propSizes.All(size => MotorPropSize.Suits(motor.Spec, size)));
    }

    private static bool TransmitterMountIsKnown(BuildParts pair)
        => pair.With<FrameSpec>().Count == 0 ||
           pair.With<VideoTransmitterSpec>().All(transmitter => transmitter.Spec.MountPatterns.Count > 0);
}
