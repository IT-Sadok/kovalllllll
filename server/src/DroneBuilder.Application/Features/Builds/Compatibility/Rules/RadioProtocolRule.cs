using DroneBuilder.Domain.Entities.Components;

namespace DroneBuilder.Application.Features.Builds.Compatibility.Rules;

public class RadioProtocolRule : ICompatibilityRule
{
    public IEnumerable<CompatibilityIssue> Check(BuildParts build)
    {
        foreach (SpecPart<RadioSpec> radio in build.With<RadioSpec>())
        {
            foreach (SpecPart<ReceiverSpec> receiver in build.With<ReceiverSpec>())
            {
                CompatibilityIssue? issue = CheckProtocol(radio, receiver) ?? CheckBands(radio, receiver);
                if (issue is not null)
                {
                    yield return issue;
                }
            }
        }
    }

    private static CompatibilityIssue? CheckProtocol(SpecPart<RadioSpec> radio, SpecPart<ReceiverSpec> receiver)
    {
        if (radio.Spec.Protocol == receiver.Spec.Protocol)
        {
            return null;
        }

        // Multi-protocol modules speak the older FrSky protocols, but not every FrSky receiver uses those.
        if (radio.Spec.Protocol == RadioProtocol.MultiProtocol && receiver.Spec.Protocol == RadioProtocol.FrSky)
        {
            return new CompatibilityIssue(IssueSeverity.Info, "radio_protocol_unknown",
                $"{radio.Name} speaks several protocols, so check that it supports the FrSky version of {receiver.Name}.",
                [radio.Id, receiver.Id]);
        }

        return new CompatibilityIssue(IssueSeverity.Error, "radio_protocol",
            $"{radio.Name} is {SpecLabels.Of(radio.Spec.Protocol)}, but {receiver.Name} is {SpecLabels.Of(receiver.Spec.Protocol)}.",
            [radio.Id, receiver.Id]);
    }

    private static CompatibilityIssue? CheckBands(SpecPart<RadioSpec> radio, SpecPart<ReceiverSpec> receiver)
    {
        if (radio.Spec.Bands.Count == 0 || receiver.Spec.Bands.Count == 0)
        {
            string unknownName = radio.Spec.Bands.Count == 0 ? radio.Name : receiver.Name;
            string otherName = radio.Spec.Bands.Count == 0 ? receiver.Name : radio.Name;
            return new CompatibilityIssue(IssueSeverity.Info, "radio_band_unknown",
                $"The frequency of {unknownName} is unknown, so {otherName} could not be checked.",
                [radio.Id, receiver.Id]);
        }

        if (radio.Spec.Bands.Intersect(receiver.Spec.Bands).Any())
        {
            return null;
        }

        return new CompatibilityIssue(IssueSeverity.Error, "radio_band",
            $"{radio.Name} works on {SpecLabels.Of(radio.Spec.Bands)}, but {receiver.Name} works on {SpecLabels.Of(receiver.Spec.Bands)}.",
            [radio.Id, receiver.Id]);
    }
}
