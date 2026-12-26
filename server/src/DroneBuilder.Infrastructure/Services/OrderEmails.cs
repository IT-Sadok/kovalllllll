using System.Globalization;
using System.Net;
using DroneBuilder.Domain.Entities;
using DroneBuilder.Domain.Events.OrderEvents;

namespace DroneBuilder.Infrastructure.Services;

public static class OrderEmails
{
    public static EmailContent Placed(Order order, string ordersUrl)
    {
        string dueAt = order.PaymentDueAt.ToString("MMM d, HH:mm", CultureInfo.InvariantCulture);

        return new EmailContent(
            $"Order {GetNumber(order)} is waiting for payment",
            $"""
             <p>We have received your order {GetNumber(order)} and reserved the parts for you.</p>
             <p>Please pay before <strong>{dueAt} UTC</strong>. After that the order is cancelled.</p>
             {ItemList(order)}
             <p><a href="{ordersUrl}">Pay for the order</a></p>
             """);
    }

    public static EmailContent Paid(Order order, string ordersUrl) => new(
        $"Payment received for order {GetNumber(order)}",
        $"""
         <p>We have received your payment for order {GetNumber(order)}. We will email you when it is sent.</p>
         {ItemList(order)}
         <p><a href="{ordersUrl}">See your orders</a></p>
         """);

    public static EmailContent Sent(Order order, string ordersUrl) => new(
        $"Order {GetNumber(order)} has been sent",
        $"""
         <p>Your order {GetNumber(order)} is on its way.</p>
         {TrackingNote(order)}
         {ItemList(order)}
         <p><a href="{ordersUrl}">See your orders</a></p>
         """);

    public static EmailContent Cancelled(Order order, OrderCancellationReason reason, string ordersUrl) => new(
        $"Order {GetNumber(order)} has been cancelled",
        $"""
         <p>{DescribeCancellation(order, reason)}</p>
         {RefundNote(order)}
         {ItemList(order)}
         <p><a href="{ordersUrl}">See your orders</a></p>
         """);

    private static string DescribeCancellation(Order order, OrderCancellationReason reason)
    {
        string number = GetNumber(order);

        return reason switch
        {
            OrderCancellationReason.ByCustomer =>
                $"You cancelled order {number}.",
            OrderCancellationReason.PaymentTimeRanOut =>
                $"Order {number} was cancelled because it was not paid in time. You can place a new order if you still want these parts.",
            _ =>
                $"The shop cancelled order {number}. If you have questions about the order or its payment, write to us in the support chat on the site."
        };
    }

    private static string TrackingNote(Order order)
    {
        if (order.TrackingNumber is null)
        {
            return string.Empty;
        }

        return $"<p>Tracking number: <strong>{WebUtility.HtmlEncode(order.TrackingNumber)}</strong> ({WebUtility.HtmlEncode(order.Carrier)})</p>";
    }

    private static string RefundNote(Order order)
    {
        if (order.RefundedAt is null)
        {
            return string.Empty;
        }

        return $"<p>We have refunded <strong>{FormatPrice(order.TotalPrice)}</strong> to the payment method you used. Banks usually need 5 to 10 business days to show it.</p>";
    }

    private static string ItemList(Order order)
    {
        IEnumerable<string> rows = order.OrderItems.Select(item =>
            $"<li>{WebUtility.HtmlEncode(item.ProductName)}, {item.Quantity} pcs: {FormatPrice(item.PriceAtPurchase * item.Quantity)}</li>");

        return $"<ul>{string.Concat(rows)}</ul><p>Total: <strong>{FormatPrice(order.TotalPrice)}</strong></p>";
    }

    // The orders page shows the same short number.
    private static string GetNumber(Order order) => order.Id.ToString()[..8].ToUpperInvariant();

    private static string FormatPrice(decimal price) => "$" + price.ToString("F2", CultureInfo.InvariantCulture);
}
