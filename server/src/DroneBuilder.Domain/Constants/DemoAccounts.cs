namespace DroneBuilder.Domain.Constants;

public static class DemoAccounts
{
    public const string EmailSuffix = "@demo.dronebuilder.local";

    public static bool IsDemo(string? email)
        => email?.EndsWith(EmailSuffix, StringComparison.OrdinalIgnoreCase) == true;
}
