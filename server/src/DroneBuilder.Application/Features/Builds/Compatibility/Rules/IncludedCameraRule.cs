using DroneBuilder.Domain.Entities;
using DroneBuilder.Domain.Entities.Components;

namespace DroneBuilder.Application.Features.Builds.Compatibility.Rules;

public class IncludedCameraRule : ICompatibilityRule
{
    public IEnumerable<CompatibilityIssue> Check(BuildParts build)
    {
        IReadOnlyList<BuildPart> cameras = build.InCategory(ProductCategory.Camera);
        IReadOnlyList<BuildPart> frames = build.InCategory(ProductCategory.Frame);

        foreach (SpecPart<VideoTransmitterSpec> kit in build.With<VideoTransmitterSpec>().Where(v => v.Spec.IncludesCamera))
        {
            foreach (BuildPart camera in cameras)
            {
                yield return new CompatibilityIssue(IssueSeverity.Warning, "camera_duplicates_kit",
                    $"{kit.Name} already includes a camera, so a separate one is not needed.",
                    [camera.ProductId, kit.Id]);
            }

            foreach (BuildPart frame in frames)
            {
                yield return new CompatibilityIssue(IssueSeverity.Info, "included_camera_size_unknown",
                    $"The size of the camera included with {kit.Name} is unknown, so check that it fits {frame.Name}.",
                    [kit.Id]);
            }
        }
    }
}
