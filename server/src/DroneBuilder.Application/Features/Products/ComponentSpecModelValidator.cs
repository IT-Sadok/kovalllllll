using FluentValidation;

namespace DroneBuilder.Application.Features.Products;

public class ComponentSpecModelValidator : AbstractValidator<ComponentSpecModel>
{
    public ComponentSpecModelValidator()
    {
        RuleFor(x => x)
            .SetInheritanceValidator(v => v
                .Add(new FrameSpecModelValidator())
                .Add(new MotorSpecModelValidator())
                .Add(new PropellerSpecModelValidator())
                .Add(new FlightControllerSpecModelValidator())
                .Add(new EscSpecModelValidator())
                .Add(new BatterySpecModelValidator())
                .Add(new VideoTransmitterSpecModelValidator())
                .Add(new CameraSpecModelValidator())
                .Add(new ReceiverSpecModelValidator())
                .Add(new AntennaSpecModelValidator())
                .Add(new StackSpecModelValidator())
                .Add(new RadioSpecModelValidator()));
    }
}
