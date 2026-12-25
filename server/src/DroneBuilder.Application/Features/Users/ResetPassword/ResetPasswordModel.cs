namespace DroneBuilder.Application.Features.Users.ResetPassword;

public class ResetPasswordModel
{
    public Guid UserId { get; set; }
    public string Token { get; set; } = string.Empty;
    public string Password { get; set; } = string.Empty;
}
