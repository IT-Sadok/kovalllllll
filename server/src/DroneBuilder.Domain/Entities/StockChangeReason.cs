using System.Text.Json.Serialization;

namespace DroneBuilder.Domain.Entities;

/// <summary>The numbers are stored in the database, so never renumber them.</summary>
[JsonConverter(typeof(JsonStringEnumConverter<StockChangeReason>))]
public enum StockChangeReason
{
    Delivery = 0,
    Correction = 1,
    DamagedOrLost = 2,
    OrderPlaced = 3,
    OrderCancelled = 4
}
