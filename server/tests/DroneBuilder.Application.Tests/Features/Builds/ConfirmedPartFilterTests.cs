using DroneBuilder.Application.Features.Builds.Compatibility;
using DroneBuilder.Domain.Entities;
using DroneBuilder.Domain.Entities.Components;

namespace DroneBuilder.Application.Tests.Features.Builds;

public class ConfirmedPartFilterTests
{
    private static BuildPart Part(ProductCategory category, ComponentSpec? spec, int quantity = 1)
        => new(Guid.NewGuid(), category.ToString(), category, spec, 10m, null, quantity);

    private static BuildPart Motor(string statorSize, decimal? shaftMm = 5m, decimal? maxCurrentA = 40m)
        => Part(ProductCategory.Motor, new MotorSpec
        {
            StatorSize = statorSize,
            Kv = 1900,
            MountPattern = MountPattern.M16x16,
            MinCells = 4,
            MaxCells = 6,
            ShaftMm = shaftMm,
            MaxCurrentA = maxCurrentA
        }, 4);

    private static BuildPart Prop(decimal diameterInch, decimal? hubMm = 5m)
        => Part(ProductCategory.Propeller, new PropellerSpec { DiameterInch = diameterInch, HubSizesMm = hubMm is null ? [] : [hubMm.Value] });

    private static BuildPart Frame(decimal propSizeInch, params MountPattern[] motorMounts)
        => Part(ProductCategory.Frame, new FrameSpec
        {
            MaxPropSizeInch = propSizeInch,
            FcMountPatterns = [MountPattern.M20x20],
            MotorMountPatterns = [.. motorMounts]
        });

    private static BuildPart Esc(decimal? currentA, BatteryConnector? connector = null)
        => Part(ProductCategory.Esc, new EscSpec
        {
            MountPatterns = [MountPattern.M20x20],
            MinCells = 3,
            MaxCells = 6,
            ContinuousCurrentA = currentA,
            BatteryConnector = connector
        });

    [Theory]
    [InlineData(false, true)]
    [InlineData(true, false)]
    public void Filter_WhenVtxIncludesCamera_ShouldNotListOtherCameras(bool includesCamera, bool expected)
    {
        // Arrange
        BuildPart vtx = Part(ProductCategory.VideoTransmitter,
            new VideoTransmitterSpec { VideoSystem = VideoSystem.DjiO4, IncludesCamera = includesCamera });
        BuildPart camera = Part(ProductCategory.Camera, new CameraSpec { VideoSystem = VideoSystem.DjiO4 });

        // Act
        bool listed = ConfirmedPartFilter.Filter(vtx, [camera]).Count == 1;

        // Assert
        Assert.Equal(expected, listed);
    }

    [Theory]
    [InlineData(new[] { RadioBand.Band24GHz }, true)]
    [InlineData(new[] { RadioBand.Band900MHz }, false)]
    [InlineData(new RadioBand[0], false)]
    public void Filter_ShouldKeepOnlyReceiversOnAKnownSharedBand(RadioBand[] receiverBands, bool expected)
    {
        // Arrange
        BuildPart radio = Part(ProductCategory.Radio,
            new RadioSpec { Protocol = RadioProtocol.ExpressLrs, Bands = [RadioBand.Band24GHz] });
        BuildPart receiver = Part(ProductCategory.Receiver,
            new ReceiverSpec { Protocol = RadioProtocol.ExpressLrs, Bands = [.. receiverBands] });

        // Act
        bool listed = ConfirmedPartFilter.Filter(radio, [receiver]).Count == 1;

        // Assert
        Assert.Equal(expected, listed);
    }

    [Theory]
    [InlineData("2207.5", 3, false)]
    [InlineData("2207.5", 5.1, true)]
    [InlineData("2207.5", 7, false)]
    [InlineData("2807", 5, false)]
    [InlineData("2807", 7.5, true)]
    [InlineData("1404", 3, true)]
    [InlineData("1404", 5, false)]
    [InlineData("1806", 5, false)]
    [InlineData("", 5, false)]
    public void Filter_ShouldKeepOnlyPropsOfTheMotorsSize(string statorSize, double diameterInch, bool expected)
    {
        // Arrange
        BuildPart motor = Motor(statorSize);
        BuildPart prop = Prop((decimal)diameterInch);

        // Act
        bool propListed = ConfirmedPartFilter.Filter(motor, [prop]).Count == 1;
        bool motorListed = ConfirmedPartFilter.Filter(prop, [motor]).Count == 1;

        // Assert
        Assert.Equal(expected, propListed);
        Assert.Equal(expected, motorListed);
    }

    [Fact]
    public void Filter_ShouldKeepOnlyFramesOfTheMotorsSizeWithAKnownMount()
    {
        // Arrange
        BuildPart fits = Frame(5m, MountPattern.M16x16);
        BuildPart tooLarge = Frame(7m, MountPattern.M16x16);
        BuildPart unknownMount = Frame(5m);

        // Act
        IReadOnlyList<Guid> confirmed = ConfirmedPartFilter.Filter(Motor("2207"), [fits, tooLarge, unknownMount]);

        // Assert
        Assert.Equal([fits.ProductId], confirmed);
    }

    [Fact]
    public void Filter_WhenTheHubOrShaftIsUnknown_ShouldDropThePart()
    {
        // Act
        IReadOnlyList<Guid> unknownHub = ConfirmedPartFilter.Filter(Motor("2207"), [Prop(5m, null)]);
        IReadOnlyList<Guid> unknownShaft = ConfirmedPartFilter.Filter(Motor("2207", null), [Prop(5m)]);

        // Assert
        Assert.Empty(unknownHub);
        Assert.Empty(unknownShaft);
    }

    [Fact]
    public void Filter_ShouldKeepOnlyEscsWithEnoughCurrentForTheMotor()
    {
        // Arrange
        BuildPart enough = Esc(50m);
        BuildPart tooWeak = Esc(45m);
        BuildPart unknown = Esc(null);

        // Act
        IReadOnlyList<Guid> confirmed = ConfirmedPartFilter.Filter(Motor("2207"), [enough, tooWeak, unknown]);

        // Assert
        Assert.Equal([enough.ProductId], confirmed);
    }

    [Fact]
    public void Filter_ShouldKeepOnlyEscsWithTheBatterysPlug()
    {
        // Arrange
        BuildPart battery = Part(ProductCategory.Battery, new BatterySpec { Cells = 6, CapacityMah = 1300, Connector = BatteryConnector.Xt60 });
        BuildPart samePlug = Esc(50m, BatteryConnector.Xt60);
        BuildPart otherPlug = Esc(50m, BatteryConnector.Xt30);
        BuildPart unknownPlug = Esc(50m);

        // Act
        IReadOnlyList<Guid> confirmed = ConfirmedPartFilter.Filter(battery, [samePlug, otherPlug, unknownPlug]);

        // Assert
        Assert.Equal([samePlug.ProductId], confirmed);
    }

    [Fact]
    public void Filter_ShouldKeepOnlyVideoAntennasWithTheTransmittersConnector()
    {
        // Arrange
        BuildPart transmitter = Part(ProductCategory.VideoTransmitter,
            new VideoTransmitterSpec { VideoSystem = VideoSystem.Analog, AntennaConnector = RfConnector.Mmcx });
        BuildPart sameConnector = Part(ProductCategory.Antenna,
            new AntennaSpec { Connector = RfConnector.Mmcx, Purpose = AntennaPurpose.Video });
        BuildPart otherConnector = Part(ProductCategory.Antenna,
            new AntennaSpec { Connector = RfConnector.Sma, Purpose = AntennaPurpose.Video });
        BuildPart forRadioControl = Part(ProductCategory.Antenna,
            new AntennaSpec { Connector = RfConnector.Mmcx, Purpose = AntennaPurpose.RadioControl });
        BuildPart unknownPurpose = Part(ProductCategory.Antenna, new AntennaSpec { Connector = RfConnector.Mmcx });

        // Act
        IReadOnlyList<Guid> confirmed = ConfirmedPartFilter.Filter(transmitter,
            [sameConnector, otherConnector, forRadioControl, unknownPurpose]);

        // Assert
        Assert.Equal([sameConnector.ProductId], confirmed);
    }

    [Theory]
    [InlineData(new[] { MountPattern.M20x20 }, true)]
    [InlineData(new[] { MountPattern.M30_5x30_5, MountPattern.M20x20 }, true)]
    [InlineData(new[] { MountPattern.M30_5x30_5 }, false)]
    [InlineData(new MountPattern[0], false)]
    public void Filter_ShouldKeepOnlyFramesThatHoldTheTransmitter(MountPattern[] mounts, bool expected)
    {
        // Arrange
        BuildPart transmitter = Part(ProductCategory.VideoTransmitter,
            new VideoTransmitterSpec { VideoSystem = VideoSystem.Analog, MountPatterns = [.. mounts] });

        // Act
        IReadOnlyList<Guid> confirmed = ConfirmedPartFilter.Filter(transmitter, [Frame(5m)]);

        // Assert
        Assert.Equal(expected, confirmed.Count == 1);
    }

    [Fact]
    public void Filter_WhenOnlyTheWeightIsUnknown_ShouldKeepThePart()
    {
        // Arrange
        BuildPart stack = Part(ProductCategory.Stack, new StackSpec { MountPatterns = [MountPattern.M20x20], MinCells = 3, MaxCells = 6 });

        // Act
        IReadOnlyList<Guid> confirmed = ConfirmedPartFilter.Filter(Frame(5m), [stack]);

        // Assert
        Assert.Equal([stack.ProductId], confirmed);
    }

    [Fact]
    public void Filter_WhenEitherPartHasNoSpec_ShouldListNothing()
    {
        // Arrange
        BuildPart withoutSpec = Part(ProductCategory.Frame, null);

        // Act
        IReadOnlyList<Guid> unknownCandidate = ConfirmedPartFilter.Filter(Motor("2207"), [withoutSpec]);
        IReadOnlyList<Guid> unknownPart = ConfirmedPartFilter.Filter(withoutSpec, [Motor("2207")]);

        // Assert
        Assert.Empty(unknownCandidate);
        Assert.Empty(unknownPart);
    }
}
