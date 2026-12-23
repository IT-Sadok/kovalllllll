using System.Globalization;
using DroneBuilder.Domain.Entities.Components;

namespace DroneBuilder.Application.Features.Builds.Compatibility;

public static class MotorPropSize
{
    // Common FPV practice, not an exact limit. Sizes in between have no typical prop, so they stay unknown.
    public static bool Suits(MotorSpec motor, decimal propInch) => StatorDiameterMm(motor) switch
    {
        >= 10 and <= 16 => propInch <= 3.5m,
        >= 20 and <= 24 => propInch is >= 4.5m and <= 6m,
        >= 26 => propInch is >= 6m and <= 8m,
        _ => false
    };

    // "2207.5" is a stator 22 mm wide and 7.5 mm tall.
    private static int? StatorDiameterMm(MotorSpec motor)
    {
        if (motor.StatorSize.Length < 4)
        {
            return null;
        }

        return int.TryParse(motor.StatorSize[..2], NumberStyles.None, CultureInfo.InvariantCulture, out int diameter)
            ? diameter
            : null;
    }
}
