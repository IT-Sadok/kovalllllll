using DroneBuilder.Domain.Entities.Components;

namespace DroneBuilder.Application.Features.Builds.Compatibility.Rules;

public class AntennaPurposeRule : ICompatibilityRule
{
    public IEnumerable<CompatibilityIssue> Check(BuildParts build)
    {
        List<Guid> transmitterIds = build.With<VideoTransmitterSpec>().Select(vtx => vtx.Id).ToList();

        foreach (SpecPart<AntennaSpec> antenna in build.With<AntennaSpec>())
        {
            if (antenna.Spec.Purpose is null)
            {
                yield return new CompatibilityIssue(IssueSeverity.Info, "antenna_purpose_unknown",
                    $"It is unknown whether {antenna.Name} is for video or radio control, so it could not be checked.",
                    [antenna.Id, .. transmitterIds]);
            }
            else if (antenna.Spec.Purpose != AntennaPurpose.Video)
            {
                yield return new CompatibilityIssue(IssueSeverity.Error, "antenna_purpose",
                    $"{antenna.Name} is a radio control antenna, so it does not work with a video transmitter.",
                    [antenna.Id, .. transmitterIds]);
            }
        }
    }
}
