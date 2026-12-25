using DroneBuilder.Application.Features.Imports.RaceDayQuads;
using DroneBuilder.Domain.Entities;
using DroneBuilder.Domain.Entities.Components;

namespace DroneBuilder.Application.Tests.Features.Imports;

public class RaceDayQuadsProductParserTests
{
    private const string BaseUrl = "https://www.racedayquads.com/";

    private static ShopifyProduct Product(string title, string body, List<string> tags, params ShopifyVariant[] variants)
        => new(123, title, "handle", body, "VENDOR", "Motor", tags,
            variants.Length > 0 ? variants.ToList() : [new ShopifyVariant(1, "Default Title", "19.99")],
            [new ShopifyImage("https://cdn.shopify.com/s/files/a.jpg?v=1")]);

    [Fact]
    public void Parse_WhenMotorHasKvVariants_ShouldCreateOneProductPerVariantWithOwnSpec()
    {
        // Arrange
        ShopifyProduct product = Product(
            "RDQ Badass 2 - 2207.5 Motor - 1400KV/1900KV",
            """
            <p>Specifications</p>
            <p>Stator Size: 2207.5<br>Motor Mounting Pattern: 16x16 mm<br>Weight: 37g (40g with hardware)</p>
            <p>1400KV</p><p>Rated Voltage (LiPo): 4-6S<br>Peak Current (60S): 33.3A<br>Max Pull: 1835g</p>
            <p>1900KV</p><p>Rated Voltage (LiPo): 4-6S<br>Peak Current (60S): 45.7A<br>Max Pull: 2058g</p>
            """,
            ["Manufacturer_RDQ", "Motor Bolt Pattern_16x16mm", "Shaft Size_5mm", "Stator Size_2207.5"],
            new ShopifyVariant(11, "1400Kv", "14.29"),
            new ShopifyVariant(12, "1900Kv", "14.29"));

        // Act
        IReadOnlyList<ImportedProduct> items =
            RaceDayQuadsProductParser.Parse(product, ProductCategory.Motor, new RaceDayQuadsCollection("22xx"), 6, BaseUrl);

        // Assert
        Assert.Equal(2, items.Count);
        ImportedProduct second = items[1];
        Assert.Equal("12", second.ExternalId);
        Assert.Equal("1900Kv", second.VariantName);
        Assert.Equal("RDQ Badass 2 - 2207.5 Motor - 1400KV/1900KV - 1900Kv", second.Name);
        Assert.Equal("RDQ", second.Manufacturer);
        Assert.Equal(37m, second.WeightGrams);
        Assert.Equal("https://www.racedayquads.com/products/handle?variant=12", second.SourceUrl);

        MotorSpec spec = Assert.IsType<MotorSpec>(second.Spec);
        Assert.Equal("2207.5", spec.StatorSize);
        Assert.Equal(1900, spec.Kv);
        Assert.Equal(MountPattern.M16x16, spec.MountPattern);
        Assert.Equal((4, 6), (spec.MinCells, spec.MaxCells));
        Assert.Equal(45.7m, spec.MaxCurrentA);
        Assert.Equal(5m, spec.ShaftMm);
        Assert.Equal(2058, spec.MaxThrustGrams);
        Assert.DoesNotContain(second.Attributes,
            a => a.Name is "Weight" or "Max Pull" or "Rated Voltage (LiPo)" or "Stator Size" or "Motor KV");
    }

    [Fact]
    public void Parse_WhenMotorCellsAreUnknown_ShouldLeaveSpecEmpty()
    {
        // Arrange
        ShopifyProduct product = Product("EMAX ECO II Series 2207 1900Kv Motor", "",
            ["Manufacturer_EMAX", "Motor Bolt Pattern_16x16mm", "Stator Size_2207"]);

        // Act
        ImportedProduct item = Assert.Single(
            RaceDayQuadsProductParser.Parse(product, ProductCategory.Motor, new RaceDayQuadsCollection("22xx"), 6, BaseUrl));

        // Assert
        Assert.Null(item.Spec);
        Assert.Null(item.VariantName);
        Assert.Equal("https://www.racedayquads.com/products/handle", item.SourceUrl);
    }

    [Fact]
    public void Parse_WhenStackListsCellsAndMountOnlyInTitle_ShouldReadThemFromTitle()
    {
        // Arrange
        ShopifyProduct product = Product(
            "iFlight BLITZ Mini F7 V1.2 E55S 2-6S 20x20 Stack/Combo (F7 FC / 55A BlheliS 4in1 ESC)",
            "<p>Supports 2-6S Lipo input</p>",
            ["Manufacturer_iFlight"]);

        // Act
        ImportedProduct item = Assert.Single(
            RaceDayQuadsProductParser.Parse(product, ProductCategory.Stack, new RaceDayQuadsCollection("stacks"), 6, BaseUrl));

        // Assert
        StackSpec spec = Assert.IsType<StackSpec>(item.Spec);
        Assert.Equal([MountPattern.M20x20], spec.MountPatterns);
        Assert.Equal((2, 6), (spec.MinCells, spec.MaxCells));
    }

    [Fact]
    public void Parse_WhenEscMountIsOnlyInTitle_ShouldPreferTagsForCellsAndTitleForMount()
    {
        // Arrange
        ShopifyProduct product = Product(
            "HAKRC HK3220 32Bit 60A 2-8S 20x20 4in1 ESC",
            "<p>Size: 34 x 42mm (20mm-20mm mounting hole)</p>",
            ["Amp Rating_60A", "Input Voltage_2S", "Input Voltage_8S", "Manufacturer_HAKRC"]);

        // Act
        ImportedProduct item = Assert.Single(
            RaceDayQuadsProductParser.Parse(product, ProductCategory.Esc, new RaceDayQuadsCollection("escs"), 6, BaseUrl));

        // Assert
        EscSpec spec = Assert.IsType<EscSpec>(item.Spec);
        Assert.Equal([MountPattern.M20x20], spec.MountPatterns);
        Assert.Equal((2, 8), (spec.MinCells, spec.MaxCells));
        Assert.Equal(60m, spec.ContinuousCurrentA);
    }

    [Theory]
    [InlineData("Sequre H743 4-8S 20x20 / 30x30 Flight Controller", "Weight: 8g", "Stack Size_20x20", new[] { MountPattern.M20x20, MountPattern.M30_5x30_5 })]
    [InlineData("NeutronRC Mini F405 2-6S Flight Controller", "Installation Hole Distance: 20x20mm, M3 / 30.5x30.5mm, M3", "Stack Size_20x20", new[] { MountPattern.M20x20, MountPattern.M30_5x30_5 })]
    [InlineData("Aikon F7 2-6S 30x30 Flight Controller", "Dimensions: 20 x 20 mm", "Stack Size_30x30", new[] { MountPattern.M30_5x30_5 })]
    public void Parse_WhenFlightController_ShouldKeepEveryMount(string title, string line, string tag, MountPattern[] expected)
    {
        // Arrange
        ShopifyProduct product = Product(title, $"<p>{line}</p>", [tag, "Input Voltage_6S"]);

        // Act
        ImportedProduct item = Assert.Single(
            RaceDayQuadsProductParser.Parse(product, ProductCategory.FlightController, new RaceDayQuadsCollection("fcs"), 6, BaseUrl));

        // Assert
        FlightControllerSpec spec = Assert.IsType<FlightControllerSpec>(item.Spec);
        Assert.Equal(expected, spec.MountPatterns.Order());
    }

    [Theory]
    [InlineData("Flywoo GOKU HM600 20x20/25x25/30x30 5.8GHz VTX", "Weight: 5g", new[] { MountPattern.M20x20, MountPattern.M25_5x25_5, MountPattern.M30_5x30_5 })]
    [InlineData("BETAFPV P1 Air Unit HD VTX", "ArtLynk Protocol: yes<br>Mounting Pattern: 25.5 x 25.5mm", new[] { MountPattern.M25_5x25_5 })]
    [InlineData("DJI O4 Air Unit Pro", "VTX Mounting Pattern: 20x20/25.5x25.5mm", new[] { MountPattern.M20x20, MountPattern.M25_5x25_5 })]
    [InlineData("Rush Tiny VTX", "Weight: 2g", new MountPattern[0])]
    public void Parse_WhenVideoTransmitter_ShouldKeepEveryMount(string title, string line, MountPattern[] expected)
    {
        // Arrange
        ShopifyProduct product = Product(title, $"<p>{line}</p>", []);

        // Act
        ImportedProduct item = Assert.Single(
            RaceDayQuadsProductParser.Parse(product, ProductCategory.VideoTransmitter, new RaceDayQuadsCollection("vtxs"), 6, BaseUrl));

        // Assert
        VideoTransmitterSpec spec = Assert.IsType<VideoTransmitterSpec>(item.Spec);
        Assert.Equal(expected, spec.MountPatterns.Order());
    }

    [Theory]
    [InlineData("Hobbywing XRotor F722 3-6S 30x30 Stack/Combo (20x20 Mounting Options)", new[] { MountPattern.M20x20, MountPattern.M30_5x30_5 })]
    [InlineData("Sequre H743 & E70 G1 4-8S 20x20 Stack/Combo", new[] { MountPattern.M20x20 })]
    public void Parse_WhenStackTitleNamesTheMounts_ShouldIgnoreTheHolesOfOneBoard(string title, MountPattern[] expected)
    {
        // Arrange
        ShopifyProduct product = Product(title, "<p>Installation Hole Distance: 20x20mm / 30.5x30.5mm</p>", ["Stack Size_20x20", "Input Voltage_6S"]);

        // Act
        ImportedProduct item = Assert.Single(
            RaceDayQuadsProductParser.Parse(product, ProductCategory.Stack, new RaceDayQuadsCollection("stacks"), 6, BaseUrl));

        // Assert
        StackSpec spec = Assert.IsType<StackSpec>(item.Spec);
        Assert.Equal(expected, spec.MountPatterns.Order());
    }

    [Theory]
    [InlineData("RadioMaster Boxer Crush RC Transmitter - ELRS 2.4GHz", RadioProtocol.ExpressLrs)]
    [InlineData("TBS Tango 2 Radio Controller - Crossfire", RadioProtocol.Crossfire)]
    [InlineData("BETAFPV LiteRadio 2 SIM Controller (Mode 2)", null)]
    public void Parse_WhenRadio_ShouldReadProtocolFromTitle(string title, RadioProtocol? expected)
    {
        // Arrange
        ShopifyProduct product = Product(title, "", ["Manufacturer_RadioMaster"]);

        // Act
        ImportedProduct item = Assert.Single(
            RaceDayQuadsProductParser.Parse(product, ProductCategory.Radio, new RaceDayQuadsCollection("radios"), 6, BaseUrl));

        // Assert
        Assert.Equal(expected, (item.Spec as RadioSpec)?.Protocol);
    }

    [Theory]
    [InlineData("4-in-1", RadioProtocol.MultiProtocol)]
    [InlineData("Black / 4in1", RadioProtocol.MultiProtocol)]
    [InlineData("CC2500 / Charcoal", RadioProtocol.MultiProtocol)]
    [InlineData("ELRS / Charcoal", RadioProtocol.ExpressLrs)]
    [InlineData("Red", RadioProtocol.ExpressLrs)]
    public void Parse_WhenRadioVariantNamesItsModule_ShouldTrustTheVariantOverTheTags(string variant, RadioProtocol expected)
    {
        // Arrange
        ShopifyProduct product = Product("RadioMaster Boxer RC Transmitter - Choose Version",
            "<p>Operating frequency: 2.400GHz-2.480GHz</p>", ["Protocol_ELRS"], new ShopifyVariant(1, variant, "99.99"));

        // Act
        ImportedProduct item = Assert.Single(
            RaceDayQuadsProductParser.Parse(product, ProductCategory.Radio, new RaceDayQuadsCollection("radios"), 6, BaseUrl));

        // Assert
        RadioSpec spec = Assert.IsType<RadioSpec>(item.Spec);
        Assert.Equal(expected, spec.Protocol);
        Assert.Equal([RadioBand.Band24GHz], spec.Bands);
    }

    [Theory]
    [InlineData("GX12 Radio - ELRS 2.4GHz M2", "Frequency: 2.400 GHz and Sub-G 900 MHz", true, true)]
    [InlineData("AX12 Radio - ELRS 2.4GHz", "Frequency: 2.400GHz OR Sub-G 900MHz", true, true)]
    [InlineData("DBR4 ExpressLRS Receiver", "Frequency Range: 2.404 - 2.479 GHz / 903.5 - 926.9 MHz", true, true)]
    [InlineData("XR2 Nano ELRS Receiver", "Frequency Range: 2.400 - 2.479GHz", true, false)]
    [InlineData("MT12 ELRS Receiver", "Frequency range: 2400-2483.5Mhz", true, false)]
    [InlineData("ES900 ELRS Receiver", "RF Frequency: 915MHz or 868MHz (Optional)", false, true)]
    [InlineData("ELRS Dual 915M PA500 Receiver", "Weight: 2g", false, true)]
    [InlineData("TX16S MK3 - ELRS Dual-Band", "Weight: 700g", true, true)]
    [InlineData("TBS Crossfire Nano Receiver", "Weight: 1g", false, true)]
    [InlineData("TBS Tracer Nano Receiver", "Weight: 1g", true, false)]
    [InlineData("ImmersionRC Ghost Atto Receiver", "Weight: 1g", true, false)]
    [InlineData("Some ELRS Receiver", "Weight: 1g", false, false)]
    public void Parse_WhenReceiver_ShouldReadBands(string title, string line, bool expect24GHz, bool expect900MHz)
    {
        // Arrange
        ShopifyProduct product = Product(title, $"<p>{line}</p>", []);

        // Act
        ImportedProduct item = Assert.Single(
            RaceDayQuadsProductParser.Parse(product, ProductCategory.Receiver, new RaceDayQuadsCollection("receivers"), 6, BaseUrl));

        // Assert
        ReceiverSpec spec = Assert.IsType<ReceiverSpec>(item.Spec);
        Assert.Equal(expect24GHz, spec.Bands.Contains(RadioBand.Band24GHz));
        Assert.Equal(expect900MHz, spec.Bands.Contains(RadioBand.Band900MHz));
    }

    [Fact]
    public void Parse_WhenReceiverHasFrequencyLine_ShouldKeepItInTheAttributes()
    {
        // Arrange
        ShopifyProduct product = Product("ES900 ELRS Receiver", "<p>RF Frequency: 915MHz FCC / 868MHz EU</p>", []);

        // Act
        ImportedProduct item = Assert.Single(
            RaceDayQuadsProductParser.Parse(product, ProductCategory.Receiver, new RaceDayQuadsCollection("receivers"), 6, BaseUrl));

        // Assert
        Assert.Contains(item.Attributes, a => a.Name == "RF Frequency");
    }

    [Theory]
    [InlineData("TrueRC Singularity 5.8GHz Stubby SMA Antenna - RHCP", "Bandwidth: 1080Mhz-1480MHz", AntennaPurpose.Video)]
    [InlineData("Lumenier DUAL-MOX HD 2.4/5.8GHz Dual-Band RP-SMA Antenna", "Weight: 4g", AntennaPurpose.Video)]
    [InlineData("TBS Tracer Immortal T 2.4GHz u.FL Antenna", "Weight: 1g", AntennaPurpose.RadioControl)]
    [InlineData("spiroNET MegaQT 915MHz RP-SMA-M-S Antenna", "Weight: 1g", AntennaPurpose.RadioControl)]
    [InlineData("Micro Vee U.FL Antenna", "Frequency Range: 5500 ~ 6000 MHz", AntennaPurpose.Video)]
    [InlineData("Moxon SMA Antenna", "Frequency: 2.4 GHz", AntennaPurpose.RadioControl)]
    [InlineData("Plain SMA Antenna", "Weight: 1g", null)]
    public void Parse_WhenAntenna_ShouldReadItsPurposeFromTheFrequency(string title, string line, AntennaPurpose? expected)
    {
        // Arrange
        ShopifyProduct product = Product(title, $"<p>{line}</p>", []);

        // Act
        ImportedProduct item = Assert.Single(
            RaceDayQuadsProductParser.Parse(product, ProductCategory.Antenna, new RaceDayQuadsCollection("any"), 6, BaseUrl));

        // Assert
        AntennaSpec spec = Assert.IsType<AntennaSpec>(item.Spec);
        Assert.Equal(expected, spec.Purpose);
    }

    [Theory]
    [InlineData("BETAFPV P1 Air Unit HD VTX", "ArtLynk Protocol: low latency", VideoSystem.ArtLynk)]
    [InlineData("Unknown Digital HD VTX", "Weight: 5g", null)]
    [InlineData("HISINGY Easy Copter FPV Camera + VTX", "Operating Frequency: 2.4GHz", null)]
    [InlineData("Axisflying OWL CVBS Coaxial HD Module FPV Camera", "Weight: 5g", VideoSystem.Analog)]
    [InlineData("RunCam Thumb 2 4K HD Action Camera", "Weight: 5g", null)]
    [InlineData("RunCam 6 - 4K Action Camera", "Weight: 5g", null)]
    [InlineData("Rush Tank 5.8GHz VTX", "Frequency: 5.8GHz", VideoSystem.Analog)]
    public void Parse_WhenVideoPart_ShouldNotGuessAnalogForDigitalOnes(string title, string line, VideoSystem? expected)
    {
        // Arrange
        ShopifyProduct product = Product(title, $"<p>{line}</p>", []);

        // Act
        ImportedProduct item = Assert.Single(
            RaceDayQuadsProductParser.Parse(product, ProductCategory.VideoTransmitter, new RaceDayQuadsCollection("any"), 6, BaseUrl));

        // Assert
        Assert.Equal(expected, (item.Spec as VideoTransmitterSpec)?.VideoSystem);
    }

    [Theory]
    [InlineData("Flywoo GOKU HM850 VTX", "Antenna Connector: U.FL", RfConnector.Ufl)]
    [InlineData("Walksnail Avatar HD Pro Kit", "Antenna: 1(IPEX)", RfConnector.Ufl)]
    [InlineData("HGLRC Zeus VTX - MMCX", "Weight: 5g", RfConnector.Mmcx)]
    [InlineData("DJI O4 Air Unit", "Antenna: Approx. 0.75 g", null)]
    public void Parse_WhenVideoTransmitterHasNoConnectorTag_ShouldReadItFromTheDescription(string title, string line, RfConnector? expected)
    {
        // Arrange
        ShopifyProduct product = Product(title, $"<p>{line}</p>", []);

        // Act
        ImportedProduct item = Assert.Single(
            RaceDayQuadsProductParser.Parse(product, ProductCategory.VideoTransmitter, new RaceDayQuadsCollection("any"), 6, BaseUrl));

        // Assert
        VideoTransmitterSpec spec = Assert.IsType<VideoTransmitterSpec>(item.Spec);
        Assert.Equal(expected, spec.AntennaConnector);
    }

    [Theory]
    [InlineData("DJI O4 Air Unit", "Image Sensor: 1/2-inch CMOS Sensor", true)]
    [InlineData("Walksnail Avatar GT Kit", "Field of View (FOV): 160°", true)]
    [InlineData("Walksnail Avatar HD Moonlight Kit w/ Micro Moonlight Camera", "FOV: Max 160°", true)]
    [InlineData("Walksnail Avatar HD V2 VTX Module", "Model: Avatar V2 module(Dual Antenna)", false)]
    [InlineData("AKK Infinite DVR VTX", "Power supply: 5V output for camera", false)]
    public void Parse_WhenVideoTransmitter_ShouldTellWhetherItComesWithACamera(string title, string line, bool expected)
    {
        // Arrange
        ShopifyProduct product = Product(title, $"<p>{line}</p>", []);

        // Act
        ImportedProduct item = Assert.Single(
            RaceDayQuadsProductParser.Parse(product, ProductCategory.VideoTransmitter, new RaceDayQuadsCollection("any"), 6, BaseUrl));

        // Assert
        VideoTransmitterSpec spec = Assert.IsType<VideoTransmitterSpec>(item.Spec);
        Assert.Equal(expected, spec.IncludesCamera);
    }

    [Theory]
    [InlineData("Air Unit (camera module excluded): Approx. 5.1 g<br>Air Unit (camera module included): Approx. 8.2 g*<br>Weight: Approx. 0.75 g", 8.2)]
    [InlineData("Air Unit (Camera excluded): Approx. 3.61g<br>Air Unit (Camera included): Approx. 6.5g", 6.5)]
    [InlineData("Air Unit (camera module excluded): Approx. 5.1 g<br>Weight: 9 g", 9)]
    public void Parse_WhenKitListsItsWeightWithTheCamera_ShouldPreferIt(string lines, double expected)
    {
        // Arrange
        ShopifyProduct product = Product("DJI O4 Air Unit", $"<p>{lines}</p>", []);

        // Act
        ImportedProduct item = Assert.Single(
            RaceDayQuadsProductParser.Parse(product, ProductCategory.VideoTransmitter, new RaceDayQuadsCollection("any"), 6, BaseUrl));

        // Assert
        Assert.Equal((decimal)expected, item.WeightGrams);
        Assert.DoesNotContain(item.Attributes, a => a.Name == "Weight");
    }

    [Theory]
    [InlineData("HDZero Eco Camera", "Dimensions: L14mm x W14mm x H13mm", 14)]
    [InlineData("HDZero Lux Camera", "Dimensions: L14mm x W16mm x H14mm", 14)]
    [InlineData("Fat Shark Aura Analog FPV Camera", "Dimensions: 19x19x28mm", 19)]
    [InlineData("Foxeer Mini Cat 4 FPV Camera", "Dimension: 22 x 22mm", 21)]
    [InlineData("BetaFPV C02 Micro FPV Camera", "Dimension: 13x11mm", null)]
    [InlineData("RunCam Split 4 V2 FPV Camera", "Lens Module Size: 14x14mm", 14)]
    [InlineData("Caddx Ratel 2 Micro FPV Camera", "Weight: 5g", 19)]
    public void Parse_WhenCamera_ShouldReadWidthFromDimensionsBeforeTheTitle(string title, string line, int? expected)
    {
        // Arrange
        ShopifyProduct product = Product(title, $"<p>{line}</p>", []);

        // Act
        ImportedProduct item = Assert.Single(
            RaceDayQuadsProductParser.Parse(product, ProductCategory.Camera, new RaceDayQuadsCollection("any"), 6, BaseUrl));

        // Assert
        CameraSpec spec = Assert.IsType<CameraSpec>(item.Spec);
        Assert.Equal(expected, spec.WidthMm);
    }

    [Theory]
    [InlineData("SkyStarsRC 2-6S 30x30 ESC", "Weight: 5g", 2, 6, null)]
    [InlineData("Aikon AK32 V3 32Bit 55A 6S 30x30 4in1 ESC", "Current Sensor Scale: 210", 3, 6, 55)]
    [InlineData("iFlight BLITZ 55A 20x20 ESC", "Current rate: 200", 3, 6, 55)]
    [InlineData("Flycolor Trinx 20x20 ESC", "Con. Current: 60A", 3, 6, 60)]
    public void Parse_WhenEsc_ShouldPreferTheCellRangeOfTheTitleAndFindTheCurrent(string title, string line, int minCells, int maxCells, int? current)
    {
        // Arrange
        ShopifyProduct product = Product(title, $"<p>{line}</p>", ["Input Voltage_3S", "Input Voltage_6S"]);

        // Act
        ImportedProduct item = Assert.Single(
            RaceDayQuadsProductParser.Parse(product, ProductCategory.Esc, new RaceDayQuadsCollection("any"), 6, BaseUrl));

        // Assert
        EscSpec spec = Assert.IsType<EscSpec>(item.Spec);
        Assert.Equal((minCells, maxCells), (spec.MinCells, spec.MaxCells));
        Assert.Equal((decimal?)current, spec.ContinuousCurrentA);
    }

    [Theory]
    [InlineData("Gemfan Hurricane 51433 Tri-Blade 5\" Prop", "Diameter: 5.1\"", 5.1, 3.5, 3)]
    [InlineData("Gemfan Vannystyle 5136 Tri-Blade 5\" Prop", "Diameter: 5.15in", 5.1, 3.5, 3)]
    [InlineData("DAL Donut Bi-Blade 5\" Prop", "Diameter of Hub: 5mm", 5.0, 3.5, 2)]
    [InlineData("Gemfan D76 Ducted Durable 5-Blade 3\" Prop", "Diameter: 76mm", 5.0, 3.5, 5)]
    public void Parse_WhenPropeller_ShouldReadSizeFromDescriptionAndTitleNumber(string title, string line, double diameter, double pitch, int blades)
    {
        // Arrange
        ShopifyProduct product = Product(title, $"<p>{line}</p>", ["Prop Pitch_5035"]);

        // Act
        ImportedProduct item = Assert.Single(
            RaceDayQuadsProductParser.Parse(product, ProductCategory.Propeller, new RaceDayQuadsCollection("any"), 6, BaseUrl));

        // Assert
        PropellerSpec spec = Assert.IsType<PropellerSpec>(item.Spec);
        Assert.Equal(((decimal)diameter, (decimal)pitch, blades), (spec.DiameterInch, spec.PitchInch, spec.BladeCount));
    }

    [Fact]
    public void Parse_WhenPropellerHasNoPitchTag_ShouldReadTheNumberInTheTitle()
    {
        // Arrange
        ShopifyProduct product = Product("Gemfan Flash 7040 Tri-Blade 7\" Prop 4 Pack", "", []);

        // Act
        ImportedProduct item = Assert.Single(RaceDayQuadsProductParser.Parse(product, ProductCategory.Propeller,
            new RaceDayQuadsCollection("7-props", 7m), 6, BaseUrl));

        // Assert
        PropellerSpec spec = Assert.IsType<PropellerSpec>(item.Spec);
        Assert.Equal((7m, 4m), (spec.DiameterInch, spec.PitchInch));
    }

    [Fact]
    public void Parse_WhenBatteryVariantsHaveDifferentPlugs_ShouldReadEachPlug()
    {
        // Arrange
        ShopifyProduct product = Product("RDQ Series 14.8V 4S 850mAh 75C LiPo Micro Battery - XT30 or XT60", "", [],
            new ShopifyVariant(1, "XT30", "9.99"), new ShopifyVariant(2, "XT60", "9.99"));

        // Act
        IReadOnlyList<ImportedProduct> items =
            RaceDayQuadsProductParser.Parse(product, ProductCategory.Battery, new RaceDayQuadsCollection("4s"), 6, BaseUrl);

        // Assert
        Assert.Equal([BatteryConnector.Xt30, BatteryConnector.Xt60],
            items.Select(i => Assert.IsType<BatterySpec>(i.Spec).Connector));
    }

    [Theory]
    [InlineData("Shaft Size_4mm", null)]
    [InlineData("Shaft Size_5mm", 5)]
    public void Parse_WhenMotorShaftIsTheBearingShaft_ShouldLeaveItUnknown(string tag, int? expected)
    {
        // Arrange
        ShopifyProduct product = Product("RCinPOWER 2807 1400Kv Motor", "<p>Max Continuous Current: 42.63A</p>",
            ["Motor Bolt Pattern_19x19mm", "Input Voltage_6S", tag]);

        // Act
        ImportedProduct item = Assert.Single(
            RaceDayQuadsProductParser.Parse(product, ProductCategory.Motor, new RaceDayQuadsCollection("28xx"), 6, BaseUrl));

        // Assert
        MotorSpec spec = Assert.IsType<MotorSpec>(item.Spec);
        Assert.Equal((decimal?)expected, spec.ShaftMm);
        Assert.Equal(42.63m, spec.MaxCurrentA);
    }

    [Fact]
    public void Parse_WhenStackBoardsHaveDifferentCellRanges_ShouldKeepTheSharedRange()
    {
        // Arrange
        ShopifyProduct product = Product("Sequre H743 & E70 G1 4-8S 20x20 Stack/Combo (70A ESC)", "",
            ["Input Voltage_2S", "Input Voltage_8S"]);

        // Act
        ImportedProduct item = Assert.Single(
            RaceDayQuadsProductParser.Parse(product, ProductCategory.Stack, new RaceDayQuadsCollection("stacks"), 6, BaseUrl));

        // Assert
        StackSpec spec = Assert.IsType<StackSpec>(item.Spec);
        Assert.Equal((4, 8), (spec.MinCells, spec.MaxCells));
        Assert.Equal(70m, spec.ContinuousCurrentA);
    }

    [Fact]
    public void Parse_WhenFrameTitleSaysMicro_ShouldNotReadItAsACameraSize()
    {
        // Arrange
        ShopifyProduct product = Product("Luma 30 Cinewhoop 3\" Micro Frame Kit", "", ["Stack Size_20x20"]);

        // Act
        ImportedProduct item = Assert.Single(
            RaceDayQuadsProductParser.Parse(product, ProductCategory.Frame, new RaceDayQuadsCollection("3-frames", 3m), 6, BaseUrl));

        // Assert
        Assert.Null(Assert.IsType<FrameSpec>(item.Spec).CameraWidthMm);
    }

    [Fact]
    public void Parse_WhenBattery_ShouldReadCellsCapacityRatingAndConnector()
    {
        // Arrange
        ShopifyProduct product = Product("RDQ Series 22.2V 6S 6000mAh 100C LiPo Battery - XT90 Anti Spark",
            "<p>Cells: 6S<br>Capacity: 6000mAh<br>Discharge Rate: 100 C<br>Discharge Lead: XT90 (Anti Spark) 74 mm Long<br>Weight: 842 g</p>",
            ["Connector_XT90", "Input Voltage_6S", "Manufacturer_RDQ"]);

        // Act
        ImportedProduct item = Assert.Single(
            RaceDayQuadsProductParser.Parse(product, ProductCategory.Battery, new RaceDayQuadsCollection("6s"), 6, BaseUrl));

        // Assert
        BatterySpec spec = Assert.IsType<BatterySpec>(item.Spec);
        Assert.Equal(6, spec.Cells);
        Assert.Equal(6000, spec.CapacityMah);
        Assert.Equal(100, spec.CRating);
        Assert.Equal(BatteryConnector.Xt90, spec.Connector);
        Assert.Equal(842m, item.WeightGrams);
    }

    [Fact]
    public void Parse_WhenFrame_ShouldTakePropSizeFromCollectionAndMountsFromTags()
    {
        // Arrange
        ShopifyProduct product = Product("Lumenier QAV-S 2 JohnnyFPV SE 5\" Frame Kit",
            "<p>Wheelbase: 226mm<br>Weight: 133g</p>",
            ["Stack Size_20x20", "Stack Size_30x30", "Stack Size_Whoop", "Motor Bolt Pattern_16x16mm"]);

        // Act
        ImportedProduct item = Assert.Single(RaceDayQuadsProductParser.Parse(product, ProductCategory.Frame,
            new RaceDayQuadsCollection("5-frames", 5m), 6, BaseUrl));

        // Assert
        FrameSpec spec = Assert.IsType<FrameSpec>(item.Spec);
        Assert.Equal(5m, spec.MaxPropSizeInch);
        Assert.Equal([MountPattern.M20x20, MountPattern.M30_5x30_5], spec.FcMountPatterns);
        Assert.Equal([MountPattern.M16x16], spec.MotorMountPatterns);
        Assert.Null(spec.CameraWidthMm);
        Assert.Contains(item.Attributes, a => a is { Name: "Wheelbase", Value: "226mm" });
    }

    [Theory]
    [InlineData("Gemfan D76 5-Blade 3\" Prop 4 Pack (5mm & 1.5mm Mounting)", new[] { 5, 1.5 })]
    [InlineData("Gemfan WinDancer 3028 Tri-Blade 3\" Prop 4 Pack  (5mm/1.5mm Mounting)", new[] { 5, 1.5 })]
    [InlineData("HQ Prop T3X2X3 Tri-Blade 3\" Prop 4 Pack", new double[0])]
    public void Parse_WhenPropFitsTwoShafts_ShouldReadBothHubSizes(string title, double[] expected)
    {
        // Arrange
        ShopifyProduct product = Product(title, "", ["Shaft Size_5mm", "Shaft Size_1.5mm"]);

        // Act
        ImportedProduct item = Assert.Single(RaceDayQuadsProductParser.Parse(product, ProductCategory.Propeller,
            new RaceDayQuadsCollection("3-props", 3m), 6, BaseUrl));

        // Assert
        PropellerSpec spec = Assert.IsType<PropellerSpec>(item.Spec);
        Assert.Equal(expected.Select(size => (decimal)size), spec.HubSizesMm);
    }

    [Fact]
    public void Parse_WhenPropHasPitchTag_ShouldReadDiameterPitchBladesAndHub()
    {
        // Arrange
        ShopifyProduct product = Product("Gemfan Hurricane 51433 Durable Tri-Blade 5\" Prop 4 Pack", "",
            ["Prop Pitch_5035", "Shaft Size_5mm"]);

        // Act
        ImportedProduct item = Assert.Single(RaceDayQuadsProductParser.Parse(product, ProductCategory.Propeller,
            new RaceDayQuadsCollection("5-props", 5m), 6, BaseUrl));

        // Assert
        PropellerSpec spec = Assert.IsType<PropellerSpec>(item.Spec);
        Assert.Equal(5m, spec.DiameterInch);
        Assert.Equal(3.5m, spec.PitchInch);
        Assert.Equal(3, spec.BladeCount);
        Assert.Equal([5m], spec.HubSizesMm);
    }

    [Fact]
    public void Parse_WhenNonComponentCategory_ShouldKeepAttributesWithoutSpec()
    {
        // Arrange
        ShopifyProduct product = Product("DJI Goggles 3", "<p>Screen: 1920x1080 Micro-OLED<br>Weight: 470g</p>", []);

        // Act
        ImportedProduct item = Assert.Single(RaceDayQuadsProductParser.Parse(product, ProductCategory.Goggles,
            new RaceDayQuadsCollection("fpv-goggles"), 6, BaseUrl));

        // Assert
        Assert.Null(item.Spec);
        Assert.Equal("VENDOR", item.Manufacturer);
        Assert.Equal(470m, item.WeightGrams);
        Assert.Contains(item.Attributes, a => a.Name == "Screen");
    }

    [Fact]
    public void Parse_ShouldCapVariants()
    {
        // Arrange
        ShopifyVariant[] variants = Enumerable.Range(1, 10)
            .Select(i => new ShopifyVariant(i, $"Color {i}", "4.99")).ToArray();
        ShopifyProduct product = Product("Prop 4 Pack", "", ["Prop Pitch_5035"], variants);

        // Act
        IReadOnlyList<ImportedProduct> items = RaceDayQuadsProductParser.Parse(product, ProductCategory.Propeller,
            new RaceDayQuadsCollection("5-props", 5m), 4, BaseUrl);

        // Assert
        Assert.Equal(4, items.Count);
    }

    [Theory]
    [InlineData("AxisFlying Manta 5 Pro O4 Pro Frame Kit - Squashed X", ProductCategory.Frame)]
    [InlineData("GEPRC BNF Mark5 6S 5\" Analog Quad - ELRS 2.4GHz", ProductCategory.ReadyToFly)]
    public void CategoryOf_WhenListedAsReadyToFly_ShouldRecognizeFrameKits(string title, ProductCategory expected)
    {
        // Arrange
        RaceDayQuadsCategorySource readyToFly =
            RaceDayQuadsCatalog.Categories.First(c => c.Category == ProductCategory.ReadyToFly);
        var product = new ShopifyProduct(1, title, "h", null, null, null, [], [], []);

        // Act & Assert
        Assert.Equal(expected, RaceDayQuadsCatalog.CategoryOf(product, readyToFly));
    }

    [Theory]
    [InlineData("NewBeeDrone INERTIA 5\" FPV Frame Parts - Top Plate", "Frames", true)]
    [InlineData("PlasmaFPV Hyperion SE 5\" Racing Frame Kit", "Frame", false)]
    [InlineData("WREKD Frame Sticker", "WREKD Swag", true)]
    public void IsExcluded_ShouldDropPartsAndForeignTypes(string title, string productType, bool expected)
    {
        // Arrange
        RaceDayQuadsCategorySource frames = RaceDayQuadsCatalog.Categories.First(c => c.Category == ProductCategory.Frame);
        var product = new ShopifyProduct(1, title, "h", null, null, productType, [], [], []);

        // Act & Assert
        Assert.Equal(expected, RaceDayQuadsCatalog.IsExcluded(product, frames));
    }
}
