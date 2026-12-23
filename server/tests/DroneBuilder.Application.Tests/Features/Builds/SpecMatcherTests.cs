using DroneBuilder.Application.Features.Builds.Compatibility;
using DroneBuilder.Domain.Entities;
using DroneBuilder.Domain.Entities.Components;

namespace DroneBuilder.Application.Tests.Features.Builds;

public class SpecMatcherTests
{
    private static BuildPart Part(ProductCategory category, ComponentSpec? spec, int quantity = 1)
        => new(Guid.NewGuid(), category.ToString(), category, spec, 10m, 10m, quantity);

    private static BuildPart Motor(MountPattern mount, int minCells = 4, decimal? shaft = 5m)
        => Part(ProductCategory.Motor,
            new MotorSpec { StatorSize = "2207", Kv = 1950, MountPattern = mount, MinCells = minCells, MaxCells = 6, ShaftMm = shaft }, 4);

    private static readonly BuildPart Frame = Part(ProductCategory.Frame, new FrameSpec
    {
        MaxPropSizeInch = 5.1m,
        FcMountPatterns = [MountPattern.M20x20],
        MotorMountPatterns = [MountPattern.M16x16]
    });

    private static readonly BuildPart Battery = Part(ProductCategory.Battery,
        new BatterySpec { Cells = 6, CapacityMah = 1300, Connector = BatteryConnector.Xt60 });

    [Fact]
    public void Match_WhenMotorFits_ShouldListOnlyTheSpecsThatWereCompared()
    {
        // Act
        IReadOnlyList<string> matched = SpecMatcher.Match([Frame], Motor(MountPattern.M16x16));

        // Assert
        Assert.Equal(["mountPattern"], matched);
    }

    [Fact]
    public void Match_WhenRadioAndReceiverShareABand_ShouldListProtocolAndBands()
    {
        // Arrange
        BuildPart radio = Part(ProductCategory.Radio,
            new RadioSpec { Protocol = RadioProtocol.ExpressLrs, Bands = [RadioBand.Band24GHz] });
        BuildPart known = Part(ProductCategory.Receiver,
            new ReceiverSpec { Protocol = RadioProtocol.ExpressLrs, Bands = [RadioBand.Band24GHz] });
        BuildPart unknown = Part(ProductCategory.Receiver, new ReceiverSpec { Protocol = RadioProtocol.ExpressLrs });

        // Act & Assert
        Assert.Equal(["protocol", "bands"], SpecMatcher.Match([radio], known));
        Assert.Empty(SpecMatcher.Match([radio], unknown));
    }

    [Fact]
    public void Match_WhenOneSpecConflicts_ShouldListNothing()
    {
        // Act
        IReadOnlyList<string> wrongMount = SpecMatcher.Match([Frame, Battery], Motor(MountPattern.M19x19));
        IReadOnlyList<string> wrongCells = SpecMatcher.Match([Frame, Battery],
            Part(ProductCategory.Motor,
                new MotorSpec { StatorSize = "2207", Kv = 2450, MountPattern = MountPattern.M16x16, MinCells = 3, MaxCells = 4 }, 4));

        // Assert
        Assert.Empty(wrongMount);
        Assert.Empty(wrongCells);
    }

    [Fact]
    public void Match_WhenTheFrameMountIsUnknown_ShouldNotClaimAMatch()
    {
        // Arrange
        BuildPart frame = Part(ProductCategory.Frame, new FrameSpec { MaxPropSizeInch = 5.1m, FcMountPatterns = [MountPattern.M20x20] });

        // Act
        IReadOnlyList<string> matched = SpecMatcher.Match([frame, Battery], Motor(MountPattern.M16x16));

        // Assert
        Assert.Empty(matched);
    }

    [Fact]
    public void Match_WhenThePropHubIsUnknown_ShouldNotClaimAMatch()
    {
        // Arrange
        BuildPart prop = Part(ProductCategory.Propeller, new PropellerSpec { DiameterInch = 5.1m, HubSizesMm = [] });

        // Act
        IReadOnlyList<string> matched = SpecMatcher.Match([Frame, Motor(MountPattern.M16x16)], prop);

        // Assert
        Assert.Empty(matched);
    }

    [Fact]
    public void Match_ShouldIgnoreThePartTheCandidateWouldReplace()
    {
        // Arrange
        BuildPart prop = Part(ProductCategory.Propeller, new PropellerSpec { DiameterInch = 5.1m, HubSizesMm = [5m] });

        // Act
        IReadOnlyList<string> matched = SpecMatcher.Match([Frame, Motor(MountPattern.M19x19), prop], Motor(MountPattern.M16x16));

        // Assert
        Assert.Equal(["mountPattern", "shaftMm"], matched);
    }

    [Fact]
    public void Match_WhenTheCandidateHasNoSpec_ShouldListNothing()
        => Assert.Empty(SpecMatcher.Match([Frame], Part(ProductCategory.Motor, null, 4)));

    [Fact]
    public void Match_WhenPlugsDiffer_ShouldStillMatchCellsButNotTheConnector()
    {
        // Arrange
        BuildPart stack = Part(ProductCategory.Stack,
            new StackSpec { MountPatterns = [MountPattern.M20x20], MinCells = 3, MaxCells = 6, BatteryConnector = BatteryConnector.Xt30 });

        // Act
        IReadOnlyList<string> matched = SpecMatcher.Match([Frame, stack], Battery);

        // Assert
        Assert.Equal(["cells"], matched);
    }
}
