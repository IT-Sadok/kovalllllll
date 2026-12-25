using System.Globalization;
using System.Text.RegularExpressions;
using DroneBuilder.Application.Features.Products;
using DroneBuilder.Domain.Entities;
using DroneBuilder.Domain.Entities.Components;

namespace DroneBuilder.Application.Features.Imports.RaceDayQuads;

public record ImportedProduct(
    string ExternalId,
    string Name,
    string? VariantName,
    decimal Price,
    string? Manufacturer,
    decimal? WeightGrams,
    string SourceUrl,
    List<ProductAttributeModel> Attributes,
    ComponentSpec? Spec,
    List<string> ImageUrls);

public static partial class RaceDayQuadsProductParser
{
    private const string DefaultVariantTitle = "Default Title";
    private const int MaxNameLength = 200;
    private const int MaxAttributes = 50;
    private const int MaxImages = 5;

    public static IReadOnlyList<ImportedProduct> Parse(ShopifyProduct product, ProductCategory category,
        RaceDayQuadsCollection collection, int maxVariants, string baseUrl)
    {
        List<ShopifyVariant> variants = product.Variants.Take(maxVariants).ToList();
        List<string> variantTitles = product.Variants.Select(v => v.Title).ToList();
        List<string> imageUrls = product.Images.Take(MaxImages).Select(i => i.Src).ToList();
        string productUrl = $"{baseUrl.TrimEnd('/')}/products/{product.Handle}";

        return variants.Select(variant =>
        {
            string? variantName = variant.Title == DefaultVariantTitle ? null : variant.Title.Trim();
            var context = new ParseContext(product, variantName,
                SpecText.ExtractKeyValues(product.BodyHtml, variant.Title, variantTitles), collection);

            ComponentSpec? spec = BuildSpec(category, context);
            decimal? weight = Weight(context);

            string name = variantName is null ? product.Title : $"{product.Title} - {variantName}";

            return new ImportedProduct(
                ExternalId: variant.Id.ToString(CultureInfo.InvariantCulture),
                Name: Truncate(name.Trim(), MaxNameLength),
                VariantName: variantName is null ? null : Truncate(variantName, 100),
                Price: decimal.Parse(variant.Price, CultureInfo.InvariantCulture),
                Manufacturer: context.Tag("Manufacturer").FirstOrDefault() ?? product.Vendor,
                WeightGrams: weight is > 0 and < 100000 ? weight : null,
                SourceUrl: variants.Count > 1 ? $"{productUrl}?variant={variant.Id}" : productUrl,
                Attributes: context.UnusedAttributes(MaxAttributes),
                Spec: spec,
                ImageUrls: imageUrls);
        }).ToList();
    }

    // The plain weight line of a kit can belong to only one of its parts, such as the antenna.
    private static decimal? Weight(ParseContext c)
    {
        decimal? listedWeight = SpecText.Grams(c.Value("weight", "netweight"));
        decimal? weightWithCamera = SpecText.Grams(c.ValuesContaining("cameraincluded"))
            ?? SpecText.Grams(c.ValuesContaining("cameramoduleincluded"));
        return weightWithCamera ?? listedWeight;
    }

    private static ComponentSpec? BuildSpec(ProductCategory category, ParseContext c) => category switch
    {
        ProductCategory.Frame => BuildFrame(c),
        ProductCategory.Motor => BuildMotor(c),
        ProductCategory.Propeller => BuildPropeller(c),
        ProductCategory.FlightController => BuildFlightController(c),
        ProductCategory.Esc => BuildEsc(c),
        ProductCategory.Stack => BuildStack(c),
        ProductCategory.Battery => BuildBattery(c),
        ProductCategory.VideoTransmitter => BuildVideoTransmitter(c),
        ProductCategory.Camera => BuildCamera(c),
        ProductCategory.Receiver => BuildReceiver(c),
        ProductCategory.Antenna => BuildAntenna(c),
        ProductCategory.Radio => BuildRadio(c),
        _ => null
    };

    private static FrameSpec? BuildFrame(ParseContext c)
    {
        decimal? propSize = c.Collection.PropSizeInch ?? InchSize(c.Product.Title);
        List<MountPattern> fcMounts = c.Tag("Stack Size").SelectMany(SpecText.MountPatterns)
            .Concat(SpecText.MountPatterns(c.Value("mountingsupport", "fcmount", "stackmount", "electronicsmount",
                "mountingpattern", "mountinghole")))
            .Distinct().ToList();
        List<MountPattern> motorMounts = c.Tag("Motor Bolt Pattern").SelectMany(SpecText.MountPatterns)
            .Concat(SpecText.MountPatterns(c.Value("motormount", "motorbolt", "motorhole")))
            .Distinct().ToList();

        if (propSize is null || fcMounts.Count == 0)
        {
            return null;
        }

        return new FrameSpec
        {
            MaxPropSizeInch = propSize.Value,
            FcMountPatterns = fcMounts,
            MotorMountPatterns = motorMounts,
            CameraWidthMm = CameraWidth(c.Value("camera"))
        };
    }

    private static MotorSpec? BuildMotor(ParseContext c)
    {
        string? shaftText = c.Value("shaftdimension", "shaftdiameter", "shaft");
        string? statorText = c.Value("statorsize");
        string? kvText = c.Value("motorkv", "kv");
        string? stator = SingleOrNull(c.Tag("Stator Size")) ?? Stator(statorText) ?? Stator(c.Product.Title);
        int? kv = Kv(c.VariantName) ?? SingleKv(kvText) ?? SingleKv(c.Product.Title);
        MountPattern? mount = c.Tag("Motor Bolt Pattern").SelectMany(SpecText.MountPatterns)
            .Concat(SpecText.MountPatterns(c.Value("motormountingpattern", "mountingpattern", "mountinghole", "motormount")))
            .Cast<MountPattern?>().FirstOrDefault();
        (int Min, int Max)? cells = Cells(c, "ratedvoltage", "inputvoltage", "voltage", "cells", "noofcells", "lipocells", "cellcount");

        if (stator is null || kv is null || mount is null || cells is null)
        {
            return null;
        }

        return new MotorSpec
        {
            StatorSize = stator,
            Kv = kv.Value,
            MountPattern = mount.Value,
            MinCells = cells.Value.Min,
            MaxCells = cells.Value.Max,
            MaxCurrentA = SpecText.FirstNumber(c.Value("peakcurrent", "maxcurrent", "maximumcurrent", "maxcontinuouscurrent")),
            ShaftMm = PropShaft(SpecText.FirstNumber(SingleOrNull(c.Tag("Shaft Size")) ?? shaftText)),
            MaxThrustGrams = (int?)SpecText.Grams(c.Value("maxpull", "maxthrust", "maximumthrust"))
        };
    }

    private static PropellerSpec? BuildPropeller(ParseContext c)
    {
        decimal? diameter = null;
        decimal? pitch = null;
        int? blades = null;

        Match size = PropSizeRegex().Match(c.Product.Title);
        if (size.Success)
        {
            diameter = decimal.Parse(size.Groups[1].Value, CultureInfo.InvariantCulture);
            pitch = decimal.Parse(size.Groups[2].Value, CultureInfo.InvariantCulture);
            blades = size.Groups[3].Success ? int.Parse(size.Groups[3].Value, CultureInfo.InvariantCulture) : null;
        }

        string? sizeNumber = c.Tag("Prop Pitch").FirstOrDefault(t => PitchTagRegex().IsMatch(t))
            ?? SingleOrNull(PropNumberRegex().Matches(c.Product.Title).Select(m => m.Value));
        if (diameter is null && sizeNumber is not null)
        {
            diameter = DescribedDiameter(c) ?? decimal.Parse(sizeNumber[..2], CultureInfo.InvariantCulture) / 10;
            pitch = decimal.Parse(sizeNumber[2..], CultureInfo.InvariantCulture) / 10;
        }

        diameter ??= c.Collection.PropSizeInch;
        blades ??= BladeCount(c.Product.Title);

        if (diameter is null)
        {
            return null;
        }

        return new PropellerSpec
        {
            DiameterInch = diameter.Value,
            PitchInch = pitch,
            BladeCount = blades,
            HubSizesMm = HubSizes(c)
        };
    }

    private static List<decimal> HubSizes(ParseContext c)
    {
        Match both = TwoHubSizesRegex().Match(c.Product.Title);
        if (both.Success)
        {
            return
            [
                decimal.Parse(both.Groups[1].Value, CultureInfo.InvariantCulture),
                decimal.Parse(both.Groups[2].Value, CultureInfo.InvariantCulture)
            ];
        }

        decimal? size = SpecText.FirstNumber(SingleOrNull(c.Tag("Shaft Size")));
        return size is null ? [] : [size.Value];
    }

    private static FlightControllerSpec? BuildFlightController(ParseContext c)
    {
        List<MountPattern> mounts = BoardMounts(c);
        (int Min, int Max)? cells = TitleCellRange(c) ?? Cells(c, "inputvoltage", "voltage", "power");
        return mounts.Count == 0 || cells is null
            ? null
            : new FlightControllerSpec { MountPatterns = mounts, MinCells = cells.Value.Min, MaxCells = cells.Value.Max };
    }

    private static EscSpec? BuildEsc(ParseContext c)
    {
        List<MountPattern> mounts = BoardMounts(c);
        (int Min, int Max)? cells = TitleCellRange(c) ?? Cells(c, "inputvoltage", "voltage", "lipo");
        if (mounts.Count == 0 || cells is null)
        {
            return null;
        }

        return new EscSpec
        {
            MountPatterns = mounts,
            MinCells = cells.Value.Min,
            MaxCells = cells.Value.Max,
            ContinuousCurrentA = ContinuousCurrent(c),
            BatteryConnector = BatteryConnectorOf(c)
        };
    }

    private static StackSpec? BuildStack(ParseContext c)
    {
        List<MountPattern> mounts = StackMounts(c);
        (int Min, int Max)? cells = StackCells(c);
        if (mounts.Count == 0 || cells is null)
        {
            return null;
        }

        return new StackSpec
        {
            MountPatterns = mounts,
            MinCells = cells.Value.Min,
            MaxCells = cells.Value.Max,
            ContinuousCurrentA = ContinuousCurrent(c),
            BatteryConnector = BatteryConnectorOf(c)
        };
    }

    private static BatterySpec? BuildBattery(ParseContext c)
    {
        (int Min, int Max)? tagCells = SpecText.CellRange(c.Tag("Input Voltage"));
        int? cells = tagCells is { } t && t.Min == t.Max ? t.Min : null;
        cells ??= SpecText.CellRange([c.Value("cells", "cellcount", "configuration") ?? string.Empty, c.Product.Title]) switch
        {
            { } r when r.Min == r.Max => r.Min,
            _ => null
        };

        int? capacity = (int?)SpecText.FirstNumber(c.Value("capacity"))
            ?? CapacityRegex().Match(c.Product.Title) switch
            {
                { Success: true } m => int.Parse(m.Groups[1].Value, CultureInfo.InvariantCulture),
                _ => null
            };

        BatteryConnector? connector = SpecText.ParseBatteryConnector(c.VariantName)
            ?? SingleOrNull(c.Tag("Connector").Select(SpecText.ParseBatteryConnector)
                .Where(x => x is not null).Distinct())
            ?? SpecText.ParseBatteryConnector(c.Value("dischargelead", "connector", "plug"))
            ?? SpecText.ParseBatteryConnector(c.Product.Title);

        if (cells is null || capacity is null or <= 0 || connector is null)
        {
            return null;
        }

        return new BatterySpec
        {
            Cells = cells.Value,
            CapacityMah = capacity.Value,
            CRating = (int?)SpecText.FirstNumber(c.Value("dischargerate", "crating", "continuousdischarge"))
                ?? CRatingRegex().Match(c.Product.Title) switch
                {
                    { Success: true } m => int.Parse(m.Groups[1].Value, CultureInfo.InvariantCulture),
                    _ => null
                },
            Connector = connector.Value
        };
    }

    private static VideoTransmitterSpec? BuildVideoTransmitter(ParseContext c)
    {
        VideoSystem? system = VideoSystemOf(c);
        return system is null
            ? null
            : new VideoTransmitterSpec
            {
                VideoSystem = system.Value,
                AntennaConnector = c.Tag("Connector").Select(SpecText.ParseRfConnector).FirstOrDefault(x => x is not null)
                    ?? SpecText.ParseRfConnector(c.ValuesContaining("rfconnector"))
                    ?? SpecText.ParseRfConnector(c.ValuesContaining("antenna"))
                    ?? SpecText.ParseRfConnector(c.Product.Title),
                MountPatterns = BoardMounts(c),
                IncludesCamera = DescribesCamera(c)
            };
    }

    // Kits are not always called kits, but only a description with a camera lists its image sensor or field of view.
    private static bool DescribesCamera(ParseContext c)
        => c.ValuesContaining("imagesensor").Length > 0
           || c.ValuesContaining("fov").Length > 0
           || c.ValuesContaining("fieldofview").Length > 0;

    private static CameraSpec? BuildCamera(ParseContext c)
    {
        VideoSystem? system = VideoSystemOf(c);
        return system is null
            ? null
            : new CameraSpec { VideoSystem = system.Value, WidthMm = CameraWidthOf(c) };
    }

    private static ReceiverSpec? BuildReceiver(ParseContext c)
    {
        RadioProtocol? protocol = SpecText.DetectRadioProtocol($"{c.Product.Title} {string.Join(' ', c.Product.Tags)}");
        return protocol is null ? null : new ReceiverSpec { Protocol = protocol.Value, Bands = RadioBands(c, protocol.Value) };
    }

    private static RadioSpec? BuildRadio(ParseContext c)
    {
        RadioProtocol? protocol = SpecText.IsMultiProtocolModule(c.VariantName)
            ? RadioProtocol.MultiProtocol
            : SpecText.DetectRadioProtocol($"{c.VariantName} {c.Product.Title} {string.Join(' ', c.Product.Tags)}");
        return protocol is null ? null : new RadioSpec { Protocol = protocol.Value, Bands = RadioBands(c, protocol.Value) };
    }

    // The title can name one band of a dual-band product, so the frequency lines of the description go first.
    private static List<RadioBand> RadioBands(ParseContext c, RadioProtocol protocol)
    {
        string[] sources = [c.VariantName ?? string.Empty, c.ValuesContaining("frequency"), c.Product.Title];
        foreach (string source in sources)
        {
            List<RadioBand> bands = SpecText.RadioBands(source);
            if (bands.Count > 0)
            {
                return bands;
            }
        }

        return protocol switch
        {
            RadioProtocol.Crossfire => [RadioBand.Band900MHz],
            RadioProtocol.Tracer or RadioProtocol.Ghost or RadioProtocol.MultiProtocol => [RadioBand.Band24GHz],
            _ => []
        };
    }

    private static AntennaSpec? BuildAntenna(ParseContext c)
    {
        RfConnector? connector = c.Tag("Connector").Select(SpecText.ParseRfConnector).FirstOrDefault(x => x is not null)
            ?? SpecText.ParseRfConnector(c.VariantName)
            ?? SpecText.ParseRfConnector(c.Product.Title);
        return connector is null
            ? null
            : new AntennaSpec
            {
                Connector = connector.Value,
                Purpose = SpecText.DetectAntennaPurpose(c.Product.Title)
                    ?? SpecText.DetectAntennaPurpose(c.ValuesContaining("frequency"))
                    ?? SpecText.DetectAntennaPurpose(c.ValuesContaining("bandwidth"))
            };
    }

    private static List<MountPattern> BoardMounts(ParseContext c)
        => c.Tag("Stack Size").SelectMany(SpecText.MountPatterns)
            .Concat(SpecText.MountPatterns(c.Value("mountinghole", "mountingpattern", "mounting")))
            .Concat(SpecText.MountPatterns(c.ValuesContaining("mount")))
            .Concat(SpecText.MountPatterns(c.ValuesContaining("hole")))
            .Concat(SpecText.MountPatterns(c.Product.Title))
            .Distinct()
            .Order()
            .ToList();

    // The hole sizes in a stack's description can belong to only one of its two boards, so the title goes first.
    private static List<MountPattern> StackMounts(ParseContext c)
    {
        List<MountPattern> titleMounts = SpecText.MountPatterns(c.Product.Title);
        return titleMounts.Count > 0 ? titleMounts.Order().ToList() : BoardMounts(c);
    }

    private static (int Min, int Max)? Cells(ParseContext c, params string[] keys)
    {
        string? text = c.Value(keys);
        return SpecText.CellRange(c.Tag("Input Voltage"))
               ?? SpecText.CellRange([text ?? string.Empty])
               ?? SpecText.CellRange([c.Product.Title]);
    }

    private static (int Min, int Max)? TitleCellRange(ParseContext c)
    {
        (int Min, int Max)? cells = SpecText.CellRange([c.Product.Title]);
        return cells is not null && cells.Value.Min < cells.Value.Max ? cells : null;
    }

    // The title and the tags can describe different boards of a stack, and the battery has to suit both.
    private static (int Min, int Max)? StackCells(ParseContext c)
    {
        (int Min, int Max)? cells = Cells(c, "inputvoltage", "voltage", "lipo");
        (int Min, int Max)? titleCells = TitleCellRange(c);
        if (cells is null || titleCells is null)
        {
            return cells;
        }

        int min = Math.Max(cells.Value.Min, titleCells.Value.Min);
        int max = Math.Min(cells.Value.Max, titleCells.Value.Max);
        return min <= max ? (min, max) : cells;
    }

    private static decimal? ContinuousCurrent(ParseContext c)
    {
        string? text = c.Value("continuouscurrent", "maxcontinuouscurrent", "constantcurrent", "contcurrent", "concurrent");
        string? titleAmps = SingleOrNull(AmpsRegex().Matches(c.Product.Title).Select(m => m.Value));
        return SpecText.FirstNumber(SingleOrNull(c.Tag("Amp Rating")) ?? text ?? titleAmps);
    }

    // Shafts of 3 and 4 mm are bearing shafts: props are made for 1.5, 2 and 5 mm.
    private static decimal? PropShaft(decimal? shaft) => shaft is 3 or 4 ? null : shaft;

    private static decimal? DescribedDiameter(ParseContext c)
    {
        Match match = DiameterRegex().Match(c.Attribute("diameter", "propellerdiameter") ?? string.Empty);
        return match.Success
            ? Math.Floor(decimal.Parse(match.Groups[1].Value, CultureInfo.InvariantCulture) * 10) / 10
            : null;
    }

    private static BatteryConnector? BatteryConnectorOf(ParseContext c)
        => SpecText.ParseBatteryConnector(c.Value("batteryconnector", "powerlead", "batterylead"));

    private static VideoSystem? VideoSystemOf(ParseContext c)
    {
        if (c.Product.BodyHtml?.Contains("ArtLynk", StringComparison.OrdinalIgnoreCase) == true)
        {
            return VideoSystem.ArtLynk;
        }

        VideoSystem? system = SpecText.DetectVideoSystem(
            $"{c.Product.Title} {c.Product.Vendor} {string.Join(' ', c.Tag("Manufacturer"))}", c.Tag("HD").Any());
        return system == VideoSystem.Analog && IsUnknownDigital(c) ? null : system;
    }

    // Analog is only the default, so a part that says it is digital or records video by itself is left for review.
    private static bool IsUnknownDigital(ParseContext c)
    {
        string title = c.Product.Title;
        bool isActionCamera = title.Contains("action camera", StringComparison.OrdinalIgnoreCase);
        bool isHd = HdRegex().IsMatch(title) && !title.Contains("CVBS", StringComparison.OrdinalIgnoreCase);
        bool usesWifiFrequency = SpecText.RadioBands(c.ValuesContaining("frequency")).Contains(RadioBand.Band24GHz);
        return isActionCamera || isHd || usesWifiFrequency;
    }

    private static string? Stator(string? text)
        => text is not null && StatorRegex().Match(text) is { Success: true } m ? m.Groups[1].Value : null;

    private static int? Kv(string? text)
        => text is not null && KvRegex().Match(text) is { Success: true } m
            ? int.Parse(m.Groups[1].Value, CultureInfo.InvariantCulture)
            : null;

    private static int? SingleKv(string? text)
    {
        if (text is null)
        {
            return null;
        }

        List<int> values = KvRegex().Matches(text)
            .Select(m => int.Parse(m.Groups[1].Value, CultureInfo.InvariantCulture))
            .Distinct().ToList();
        return values.Count == 1 ? values[0] : null;
    }

    private static decimal? InchSize(string text)
        => InchRegex().Match(text) is { Success: true } m ? decimal.Parse(m.Groups[1].Value, CultureInfo.InvariantCulture) : null;

    private static int? CameraWidthOf(ParseContext c)
    {
        string dimensions = $"{c.ValuesContaining("dimension")} {c.ValuesContaining("modulesize")}";
        return string.IsNullOrWhiteSpace(dimensions) ? CameraWidth(c.Product.Title) : StandardCameraWidth(dimensions);
    }

    private static int? StandardCameraWidth(string dimensions)
    {
        foreach (Match number in SizeNumberRegex().Matches(dimensions))
        {
            switch (number.Value)
            {
                case "14":
                    return 14;
                case "19":
                    return 19;
                case "21" or "22":
                    return 21;
                case "28":
                    return 28;
            }
        }

        return null;
    }

    private static int? CameraWidth(string? text)
    {
        string lower = text?.ToLowerInvariant() ?? string.Empty;
        return lower switch
        {
            _ when lower.Contains("nano") => 14,
            _ when lower.Contains("micro") => 19,
            _ when lower.Contains("mini") => 21,
            _ when lower.Contains("full size") => 28,
            _ => null
        };
    }

    private static int? BladeCount(string title)
    {
        Match number = BladesRegex().Match(title);
        if (number.Success)
        {
            return int.Parse(number.Groups[1].Value, CultureInfo.InvariantCulture);
        }

        string lower = title.ToLowerInvariant();
        return lower switch
        {
            _ when lower.Contains("tri-blade") || lower.Contains("triblade") => 3,
            _ when lower.Contains("bi-blade") => 2,
            _ when lower.Contains("quad-blade") => 4,
            _ => null
        };
    }

    private static T? SingleOrNull<T>(IEnumerable<T> values)
    {
        List<T> list = values.Distinct().ToList();
        return list.Count == 1 ? list[0] : default;
    }

    private static string Truncate(string value, int length) => value.Length <= length ? value : value[..length].TrimEnd();

    [GeneratedRegex(@"(\d{3,5})\s*kv\b", RegexOptions.IgnoreCase)]
    private static partial Regex KvRegex();

    [GeneratedRegex(@"(?<![\d.])(\d{4}(?:\.\d)?)(?![\d.])(?!\s*kv)", RegexOptions.IgnoreCase)]
    private static partial Regex StatorRegex();

    [GeneratedRegex(@"(\d(?:\.\d)?)\s*[x×]\s*(\d(?:\.\d+)?)(?:\s*[x×]\s*(\d))?", RegexOptions.IgnoreCase)]
    private static partial Regex PropSizeRegex();

    [GeneratedRegex(@"^\d{4}$")]
    private static partial Regex PitchTagRegex();

    [GeneratedRegex(@"(?<!\w)\d{4}(?!\w)")]
    private static partial Regex PropNumberRegex();

    [GeneratedRegex(@"^(\d+(?:\.\d+)?)\s*(?:""|”|″|-?inch\b|in\b)", RegexOptions.IgnoreCase)]
    private static partial Regex DiameterRegex();

    [GeneratedRegex(@"(\d(?:\.\d)?)\s*mm\s*[&/]\s*(\d(?:\.\d)?)\s*mm", RegexOptions.IgnoreCase)]
    private static partial Regex TwoHubSizesRegex();

    [GeneratedRegex(@"\b(\d)[\s-]blade", RegexOptions.IgnoreCase)]
    private static partial Regex BladesRegex();

    [GeneratedRegex(@"(?<![\w.])\d{2,3}\s*A\b")]
    private static partial Regex AmpsRegex();

    [GeneratedRegex(@"\bHD\b", RegexOptions.IgnoreCase)]
    private static partial Regex HdRegex();

    [GeneratedRegex(@"\d+(?:\.\d+)?")]
    private static partial Regex SizeNumberRegex();

    [GeneratedRegex(@"(\d(?:\.\d)?)\s*(?:""|”|″|-?inch\b|in\b)", RegexOptions.IgnoreCase)]
    private static partial Regex InchRegex();

    [GeneratedRegex(@"(\d{3,5})\s*mAh", RegexOptions.IgnoreCase)]
    private static partial Regex CapacityRegex();

    [GeneratedRegex(@"\b(\d{2,3})\s*C\b")]
    private static partial Regex CRatingRegex();

    private sealed class ParseContext(
        ShopifyProduct product,
        string? variantName,
        List<KeyValuePair<string, string>> values,
        RaceDayQuadsCollection collection)
    {
        private readonly HashSet<string> _consumed = [];

        public ShopifyProduct Product => product;
        public string? VariantName => variantName;
        public RaceDayQuadsCollection Collection => collection;

        public IEnumerable<string> Tag(string key)
            => product.Tags
                .Where(t => t.StartsWith(key + "_", StringComparison.OrdinalIgnoreCase))
                .Select(t => t[(key.Length + 1)..].Trim())
                .Where(v => v.Length > 0);

        public string? Value(params string[] keys)
        {
            foreach (string key in keys)
            {
                KeyValuePair<string, string> match = values.FirstOrDefault(p => SpecText.NormalizeKey(p.Key).StartsWith(key));
                if (match.Key is not null)
                {
                    _consumed.Add(SpecText.NormalizeKey(match.Key));
                    return match.Value;
                }
            }

            return null;
        }

        // Unlike Value, leaves the line in the attributes of the product page.
        public string? Attribute(params string[] names)
            => values.Where(p => names.Contains(SpecText.NormalizeKey(p.Key))).Select(p => p.Value).FirstOrDefault();

        public string ValuesContaining(string key)
            => string.Join(" / ", values.Where(p => SpecText.NormalizeKey(p.Key).Contains(key)).Select(p => p.Value));

        public List<ProductAttributeModel> UnusedAttributes(int max)
            => values
                .Where(p => !_consumed.Contains(SpecText.NormalizeKey(p.Key)))
                .Take(max)
                .Select(p => new ProductAttributeModel(Truncate(p.Key, 100), Truncate(p.Value, 500)))
                .ToList();
    }
}
