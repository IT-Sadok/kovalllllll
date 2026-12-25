using DroneBuilder.Domain.Entities;
using DroneBuilder.Domain.Entities.Components;

namespace DroneBuilder.Application.Features.Builds.Compatibility;

public static class CompatiblePartFilter
{
    private static readonly HashSet<string> HidingWarningCodes = ["prop_undersized"];

    public static IReadOnlyList<Guid> Filter(IReadOnlyList<BuildPart> selected, IEnumerable<BuildPart> candidates,
        bool kitsReplaceCamera = false)
    {
        List<BuildPart> selectedWithoutCamera = selected.Where(part => part.Category != ProductCategory.Camera).ToList();
        var compatible = new List<Guid>();

        foreach (BuildPart candidate in candidates)
        {
            bool replacesCamera = kitsReplaceCamera && candidate.Spec is VideoTransmitterSpec { IncludesCamera: true };
            if (Fits(replacesCamera ? selectedWithoutCamera : selected, candidate))
            {
                compatible.Add(candidate.ProductId);
            }
        }

        return compatible;
    }

    public static bool Fits(IReadOnlyList<BuildPart> selected, BuildPart candidate)
        => candidate.Spec is not null && !DoesNotFit(selected, candidate);

    private static bool DoesNotFit(IReadOnlyList<BuildPart> selected, BuildPart candidate)
    {
        var build = new BuildParts([.. selected.Where(p => p.ProductId != candidate.ProductId), candidate]);

        return CompatibilityChecker.Check(build)
            .Any(issue => issue.ProductIds.Contains(candidate.ProductId) &&
                          (issue.Severity == IssueSeverity.Error || HidingWarningCodes.Contains(issue.Code)));
    }
}
