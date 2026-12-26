namespace DroneBuilder.Domain.Entities;

public class SupportMessageBuildItem
{
    public Guid Id { get; set; }
    public Guid MessageId { get; set; }
    public SupportMessage? Message { get; set; }
    public Guid ProductId { get; set; }
    public Product? Product { get; set; }
    public int Quantity { get; set; }
}
