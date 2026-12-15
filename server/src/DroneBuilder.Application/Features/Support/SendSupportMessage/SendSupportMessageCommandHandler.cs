using DroneBuilder.Application.Common.Abstractions;
using DroneBuilder.Application.Common.Contexts;
using DroneBuilder.Application.Common.Errors;
using DroneBuilder.Application.Common.Mediator.Interfaces;
using DroneBuilder.Application.Common.Repositories;
using DroneBuilder.Domain.Entities;
using FluentResults;

namespace DroneBuilder.Application.Features.Support.SendSupportMessage;

public class SendSupportMessageCommandHandler(
    ISupportRepository supportRepository,
    IProductRepository productRepository,
    ISupportNotifier notifier,
    IUserContext userContext)
    : ICommandHandler<SendSupportMessageCommand, SupportMessageModel>
{
    public async Task<Result<SupportMessageModel>> ExecuteCommandAsync(SendSupportMessageCommand command,
        CancellationToken cancellationToken)
    {
        Product? product = null;
        if (command.Model.ProductId is { } productId)
        {
            product = await productRepository.GetProductByIdAsync(productId, cancellationToken);
            if (product is null)
            {
                return Result.Fail(new NotFoundError($"Product with id {productId} not found."));
            }
        }

        SupportConversation? conversation =
            await supportRepository.GetByUserIdAsync(userContext.UserId, cancellationToken);
        if (conversation is null)
        {
            conversation = new SupportConversation { UserId = userContext.UserId };
            await supportRepository.AddConversationAsync(conversation, cancellationToken);
        }

        var message = new SupportMessage
        {
            ConversationId = conversation.Id,
            Text = command.Model.Text.Trim(),
            ProductId = product?.Id,
            Product = product
        };
        await supportRepository.AddMessageAsync(message, cancellationToken);

        conversation.IsClosed = false;
        conversation.LastMessageAt = message.CreatedAt;
        await supportRepository.SaveChangesAsync(cancellationToken);

        await notifier.MessageSentAsync(conversation, message, userContext.UserEmail, cancellationToken);

        return Result.Ok(message.ToModel());
    }
}

public record SendSupportMessageCommand(SendSupportMessageModel Model);
