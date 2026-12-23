using DroneBuilder.Application.Features.Products;
using DroneBuilder.Application.Features.Products.SetProductSpec;
using DroneBuilder.Domain.Entities.Components;
using FluentValidation.Results;

namespace DroneBuilder.Application.Tests.Features.Products;

public class SetProductSpecCommandValidatorTests
{
    private readonly SetProductSpecCommandValidator _validator = new();

    private static readonly Guid ProductId = Guid.NewGuid();

    [Fact]
    public void Validate_WhenMotorSpecIsValid_ShouldPass()
    {
        // Arrange
        var command = new SetProductSpecCommand(ProductId,
            new MotorSpecModel("2207", 1950, MountPattern.M16x16, 6, 6, 45m, 5m));

        // Act
        ValidationResult result = _validator.Validate(command);

        // Assert
        Assert.True(result.IsValid);
    }

    [Fact]
    public void Validate_WhenMaxCellsLessThanMinCells_ShouldFail()
    {
        // Arrange
        var command = new SetProductSpecCommand(ProductId,
            new EscSpecModel([MountPattern.M30_5x30_5], 6, 4, 55m, BatteryConnector.Xt60));

        // Act
        ValidationResult result = _validator.Validate(command);

        // Assert
        Assert.False(result.IsValid);
        Assert.Contains(result.Errors, e => e.PropertyName.EndsWith(nameof(EscSpecModel.MaxCells)));
    }

    [Fact]
    public void Validate_WhenFrameHasNoFcMountPatterns_ShouldFail()
    {
        // Arrange
        var command = new SetProductSpecCommand(ProductId, new FrameSpecModel(5m, [], [], 19));

        // Act
        ValidationResult result = _validator.Validate(command);

        // Assert
        Assert.False(result.IsValid);
        Assert.Single(result.Errors);
        Assert.Contains(nameof(FrameSpecModel.FcMountPatterns), result.Errors[0].PropertyName);
    }

    [Fact]
    public void Validate_WhenMountsAreEmpty_ShouldFailForABoardAndPassForATransmitter()
    {
        // Arrange
        var board = new SetProductSpecCommand(ProductId, new FlightControllerSpecModel([], 3, 6));
        var transmitter = new SetProductSpecCommand(ProductId, new VideoTransmitterSpecModel(VideoSystem.Analog, null, []));
        var notSent = new SetProductSpecCommand(ProductId, new VideoTransmitterSpecModel(VideoSystem.Analog, null, null!));

        // Act & Assert
        Assert.False(_validator.Validate(board).IsValid);
        Assert.True(_validator.Validate(transmitter).IsValid);
        Assert.False(_validator.Validate(notSent).IsValid);
    }

    [Fact]
    public void Validate_WhenRadioBandsAreUnknown_ShouldPassOnlyWhenTheListIsSent()
    {
        // Arrange
        var unknown = new SetProductSpecCommand(ProductId, new RadioSpecModel(RadioProtocol.ExpressLrs, []));
        var notSent = new SetProductSpecCommand(ProductId, new RadioSpecModel(RadioProtocol.ExpressLrs, null!));
        var notReal = new SetProductSpecCommand(ProductId, new ReceiverSpecModel(RadioProtocol.ExpressLrs, [(RadioBand)9]));

        // Act & Assert
        Assert.True(_validator.Validate(unknown).IsValid);
        Assert.False(_validator.Validate(notSent).IsValid);
        Assert.False(_validator.Validate(notReal).IsValid);
    }

    [Fact]
    public void Validate_WhenSecondaryFieldsAreUnknown_ShouldPass()
    {
        // Arrange
        var command = new SetProductSpecCommand(ProductId,
            new FrameSpecModel(5m, [MountPattern.M30_5x30_5], [], null));

        // Act
        ValidationResult result = _validator.Validate(command);

        // Assert
        Assert.True(result.IsValid);
    }

    [Fact]
    public void Validate_WhenEnumValueIsUndefined_ShouldFail()
    {
        // Arrange
        var command = new SetProductSpecCommand(ProductId, new AntennaSpecModel((RfConnector)42, null));

        // Act
        ValidationResult result = _validator.Validate(command);

        // Assert
        Assert.False(result.IsValid);
    }

    [Fact]
    public void Validate_WhenSpecIsNull_ShouldFail()
    {
        // Arrange
        var command = new SetProductSpecCommand(ProductId, null!);

        // Act
        ValidationResult result = _validator.Validate(command);

        // Assert
        Assert.False(result.IsValid);
    }
}
