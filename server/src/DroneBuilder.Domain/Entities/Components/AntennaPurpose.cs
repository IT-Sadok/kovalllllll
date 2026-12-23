using System.Text.Json.Serialization;

namespace DroneBuilder.Domain.Entities.Components;

[JsonConverter(typeof(JsonStringEnumConverter<AntennaPurpose>))]
public enum AntennaPurpose
{
    Video = 0,
    RadioControl = 1
}
