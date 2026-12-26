namespace DroneBuilder.Application.Features.Warehouses;

public enum StockLevel
{
    /// <summary>Nothing is free to sell.</summary>
    Out = 0,

    /// <summary>From one free part up to <see cref="StockLevels.LowMaximum"/>.</summary>
    Low = 1
}

public static class StockLevels
{
    public const int LowMaximum = 4;
}
