using System.Text.Json.Serialization;

namespace DroneBuilder.Domain.Entities.Components;

[JsonConverter(typeof(JsonStringEnumConverter<RadioBand>))]
public enum RadioBand
{
    Band24GHz = 0,
    Band900MHz = 1
}
