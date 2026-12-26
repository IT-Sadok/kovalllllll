using DroneBuilder.Application.Common.Abstractions;
using DroneBuilder.Application.Common.Contexts;
using DroneBuilder.Application.Common.Errors;
using DroneBuilder.Application.Common.Mediator.Interfaces;
using DroneBuilder.Application.Common.Repositories;
using DroneBuilder.Domain.Entities;
using FluentResults;

namespace DroneBuilder.Application.Features.Support.ReplyToSupportConversation;

public class ReplyToSupportConversationCommandHandler(
    ISupportRepository supportRepository,
    IProductRepository productRepository,
    ISupportNotifier notifier,
    IUserContext userContext)
    : ICommandHandler<ReplyToSupportConversationCommand, SupportMessageModel>
{
    public async Task<Result<SupportMessageModel>> ExecuteCommandAsync(ReplyToSupportConversationCommand command,
        CancellationToken cancellationToken)
    {
        SupportConversation? conversation =
            await supportRepository.GetByIdAsync(command.ConversationId, cancellationToken);
        if (conversation is null)
        {
            return Result.Fail(new NotFoundError($"Conversation with id {command.ConversationId} not found."));
        }

        Product? product = null;
        if (command.Model.ProductId is not null)
        {
            product = await productRepository.GetProductByIdAsync(command.Model.ProductId.Value, cancellationToken);
            if (product is null)
            {
                return Result.Fail(new NotFoundError($"Product with id {command.Model.ProductId} not found."));
            }
        }

        var message = new SupportMessage
        {
            ConversationId = conversation.Id,
            FromAdmin = true,
            AdminId = userContext.UserId,
            Text = command.Model.Text.Trim(),
            ProductId = product?.Id,
            Product = product
        };
        await supportRepository.AddMessageAsync(message, cancellationToken);

        conversation.AssignedToId ??= userContext.UserId;
        conversation.IsClosed = false;
        conversation.LastMessageAt = message.CreatedAt;
        await supportRepository.SaveChangesAsync(cancellationToken);

        await notifier.MessageSentAsync(conversation, message, conversation.User?.Email ?? string.Empty,
            cancellationToken);

        return Result.Ok(message.ToModel());
    }
}

public record ReplyToSupportConversationCommand(Guid ConversationId, ReplySupportMessageModel Model);
