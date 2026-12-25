namespace DroneBuilder.Application.Common.Options;

public class OrderReservationOptions
{
    public int TimeToLiveMinutes { get; set; } = 30;

    public int SweepIntervalMinutes { get; set; } = 1;
}
