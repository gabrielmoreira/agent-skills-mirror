# Technical Indicators

Technical indicators analyze financial data (open, high, low, close, volume) to show trend, momentum and volatility. Add an indicator to the `TechnicalIndicators` collection of `SfCartesianChart`.

## Table of Contents
- [Supported Indicators](#supported-indicators)
- [Binding Data](#binding-data)
- [Common Properties](#common-properties)
- [Using a Secondary Axis](#using-a-secondary-axis)
- [Indicator Types](#indicator-types)
- [Troubleshooting](#troubleshooting)

## Supported Indicators

| Class | Indicator | Plots on |
|---|---|---|
| `AccumulationDistributionIndicator` | Accumulation Distribution (A/D) | Secondary axis |
| `AverageTrueRangeIndicator` | Average True Range (ATR) | Secondary axis |
| `BollingerBandIndicator` | Bollinger Band | Price axis |
| `ExponentialAverageIndicator` | Exponential Moving Average (EMA) | Price axis |
| `MACDTechnicalIndicator` | MACD | Secondary axis |
| `MomentumTechnicalIndicator` | Momentum | Secondary axis |
| `RSITechnicalIndicator` | Relative Strength Index (RSI) | Secondary axis |
| `SimpleAverageIndicator` | Simple Moving Average (SMA) | Price axis |
| `StochasticTechnicalIndicator` | Stochastic | Secondary axis |
| `TriangularAverageIndicator` | Triangular Moving Average (TMA) | Price axis |

## Binding Data

An indicator gets its data in one of two ways.

### Direct Data Binding

Set `ItemsSource`, `XBindingPath`, `Open`, `High`, `Low` and `Close` on the indicator.

```xaml
<chart:SfCartesianChart>
    <chart:SfCartesianChart.XAxes>
        <chart:DateTimeAxis />
    </chart:SfCartesianChart.XAxes>
    <chart:SfCartesianChart.YAxes>
        <chart:NumericalAxis />
    </chart:SfCartesianChart.YAxes>

    <chart:SfCartesianChart.TechnicalIndicators>
        <chart:SimpleAverageIndicator ItemsSource="{Binding StockData}"
                                      XBindingPath="Date"
                                      Open="Open"
                                      High="High"
                                      Low="Low"
                                      Close="Close"
                                      Period="14" />
    </chart:SfCartesianChart.TechnicalIndicators>
</chart:SfCartesianChart>
```

```csharp
SfCartesianChart chart = new SfCartesianChart();
chart.XAxes.Add(new DateTimeAxis());
chart.YAxes.Add(new NumericalAxis());

chart.TechnicalIndicators.Add(new SimpleAverageIndicator()
{
    ItemsSource = viewModel.StockData,
    XBindingPath = "Date",
    Open = "Open",
    High = "High",
    Low = "Low",
    Close = "Close",
    Period = 14
});
```

### Binding via SeriesName

Set `SeriesName` to the `Name` of an existing financial series (`CandleSeries` or `HiLoOpenCloseSeries`). The indicator reuses that series data. When `SeriesName` matches a series, the series data takes precedence.

```xaml
<chart:SfCartesianChart>
    <chart:SfCartesianChart.XAxes>
        <chart:DateTimeAxis />
    </chart:SfCartesianChart.XAxes>
    <chart:SfCartesianChart.YAxes>
        <chart:NumericalAxis />
    </chart:SfCartesianChart.YAxes>

    <chart:SfCartesianChart.Series>
        <chart:CandleSeries Name="PriceSeries"
                            ItemsSource="{Binding StockData}"
                            XBindingPath="Date"
                            Open="Open" High="High" Low="Low" Close="Close" />
    </chart:SfCartesianChart.Series>

    <chart:SfCartesianChart.TechnicalIndicators>
        <chart:SimpleAverageIndicator SeriesName="PriceSeries" Period="14" />
    </chart:SfCartesianChart.TechnicalIndicators>
</chart:SfCartesianChart>
```

```csharp
chart.Series.Add(new CandleSeries()
{
    Name = "PriceSeries",
    ItemsSource = viewModel.StockData,
    XBindingPath = "Date",
    Open = "Open", High = "High", Low = "Low", Close = "Close"
});

chart.TechnicalIndicators.Add(new SimpleAverageIndicator()
{
    SeriesName = "PriceSeries",
    Period = 14
});
```

## Common Properties

All indicators inherit from `FinancialTechnicalIndicator`.

| Property | Description | Default |
|---|---|---|
| `SeriesName` | Name of the financial series to take data from | none |
| `ItemsSource` | Data collection used for the calculation | none |
| `XBindingPath` | Property path for X values (dates or periods) | none |
| `Open`, `High`, `Low`, `Close` | Property paths for each price | none |
| `Period` | Number of periods in the calculation. Not used by `AccumulationDistributionIndicator` | `14` |
| `Stroke` | Brush of the main line | `#2196F3` |
| `StrokeWidth` | Thickness of the main line | `2` |
| `StrokeDashArray` | Dash and gap pattern of the line | none |
| `IsVisible` | Shows or hides the indicator | `true` |
| `Opacity` | Transparency, 0 to 1 | `1` |
| `XAxisName`, `YAxisName` | Axes the indicator uses | none |
| `Label` | Legend text | none |
| `LegendIcon` | Legend icon shape | `ChartLegendIconType.HorizontalLine` |
| `ShowTrackballLabel` | Shows the value in the trackball | `true` |
| `TrackballLabelTemplate` | Template for the trackball value | none |
| `EnableAnimation` | Animates the line on first render | `false` |

## Using a Secondary Axis

Oscillators (RSI, MACD, Stochastic, Momentum, ATR, A/D) use their own value scale. Add a second `NumericalAxis`, give it a `Name`, and set the indicator `YAxisName` to that name.

```xaml
<chart:SfCartesianChart>
    <chart:SfCartesianChart.YAxes>
        <chart:NumericalAxis />
        <chart:NumericalAxis Name="indicatorAxis"
                             CrossesAt="{x:Static sys:Double.MaxValue}"
                             Minimum="0" Maximum="100" Interval="20" />
    </chart:SfCartesianChart.YAxes>

    <chart:SfCartesianChart.Series>
        <chart:CandleSeries Name="OHLC"
                            ItemsSource="{Binding StockData}"
                            XBindingPath="Date"
                            Open="Open" High="High" Low="Low" Close="Close" />
    </chart:SfCartesianChart.Series>

    <chart:SfCartesianChart.TechnicalIndicators>
        <chart:RSITechnicalIndicator SeriesName="OHLC"
                                     YAxisName="indicatorAxis"
                                     Period="14" />
    </chart:SfCartesianChart.TechnicalIndicators>
</chart:SfCartesianChart>
```

`sys` is `xmlns:sys="clr-namespace:System;assembly=mscorlib"`.

```csharp
chart.TechnicalIndicators.Add(new RSITechnicalIndicator()
{
    SeriesName = "OHLC",
    YAxisName = "indicatorAxis",
    Period = 14
});
```

## Indicator Types

The examples assume a `CandleSeries` named `OHLC` and, for secondary-axis indicators, a named secondary axis.

### Value Type (SMA, EMA, TMA)

`SimpleAverageIndicator`, `ExponentialAverageIndicator` and `TriangularAverageIndicator` have a `ValueType` property of type `IndicatorValueType` (`Open`, `High`, `Low`, `Close`). The default is `IndicatorValueType.Close`.

```xaml
<chart:ExponentialAverageIndicator SeriesName="OHLC"
                                   Period="12"
                                   ValueType="Close"
                                   Stroke="#4CAF50"
                                   StrokeWidth="2" />
```

```csharp
chart.TechnicalIndicators.Add(new ExponentialAverageIndicator()
{
    SeriesName = "OHLC",
    Period = 12,
    ValueType = IndicatorValueType.Close,
    Stroke = new SolidColorBrush(Color.FromArgb("#4CAF50")),
    StrokeWidth = 2
});
```

Notes:
- SMA plots points only after `Period` data points exist.
- EMA starts from the SMA of the first `Period` points, then weights recent prices more.
- TMA is `SMA(SMA(price))`. It plots only after `(2 * Period) - 1` points and lags more than SMA and EMA.

### Accumulation Distribution (A/D)

Set `Volume` to the property path for trading volume (default `string.Empty`). Volume values must be non-negative. A/D has no `Period`.

```xaml
<chart:AccumulationDistributionIndicator ItemsSource="{Binding StockData}"
                                         XBindingPath="Date"
                                         Open="Open" High="High" Low="Low" Close="Close"
                                         Volume="Volume"
                                         YAxisName="volumeIndicatorAxis" />
```

### Average True Range (ATR)

Measures volatility, not direction. Plot it on a secondary axis.

```xaml
<chart:AverageTrueRangeIndicator SeriesName="OHLC" YAxisName="atrAxis" />
```

### Bollinger Band

Draws a center average line with an upper and lower band on the price axis.

| Property | Description | Default |
|---|---|---|
| `StandardDeviation` | Multiplier that sets the band width | `2` |
| `UpperStroke`, `UpperStrokeWidth` | Upper band line | `#C15146`, `2` |
| `LowerStroke`, `LowerStrokeWidth` | Lower band line | `#90A74F`, `2` |
| `BandFill` | Fill between the bands | `#1A49454F` |

```xaml
<chart:BollingerBandIndicator SeriesName="OHLC" Period="14" StandardDeviation="1" />
```

### Momentum

Compares the current close with the close `Period` bars ago. The line oscillates around a reference line at `100`. Style that line with `UpperStroke` (`#C15146`) and `UpperStrokeWidth` (`2`).

```xaml
<chart:MomentumTechnicalIndicator SeriesName="OHLC" YAxisName="momentumAxis" Period="14" />
```

### MACD

`Period` is the signal-line period (default `9` for MACD).

| Property | Description | Default |
|---|---|---|
| `ShortPeriod` | Fast EMA period | `12` |
| `LongPeriod` | Slow EMA period | `26` |
| `Type` | `MACDType.Line`, `Histogram` or `Both` | `MACDType.Both` |
| `MACDLineStroke` | Brush of the MACD line | `#FCD404` |
| `MACDLineWidth` | Thickness of the MACD line | `2` |
| `PositiveFill` | Histogram fill above zero | `#90A74F` |
| `NegativeFill` | Histogram fill below zero | `#C15146` |

```xaml
<chart:MACDTechnicalIndicator SeriesName="OHLC"
                              YAxisName="macdAxis"
                              Type="Both"
                              ShortPeriod="12"
                              LongPeriod="26"
                              Period="9" />
```

Use a dedicated secondary axis centered on zero, for example `Minimum="-10" Maximum="10"`.

### RSI

| Property | Description | Default |
|---|---|---|
| `OverBought` | Overbought threshold | `80` |
| `OverSold` | Oversold threshold | `20` |
| `ShowZones` | Draws the threshold lines | `true` |
| `UpperStroke`, `UpperStrokeWidth` | Overbought line | `#C15146`, `2` |
| `LowerStroke`, `LowerStrokeWidth` | Oversold line | `#90A74F`, `2` |

```xaml
<chart:RSITechnicalIndicator SeriesName="OHLC"
                             YAxisName="rsiAxis"
                             Period="14"
                             OverBought="70"
                             OverSold="30"
                             ShowZones="True" />
```

Set the secondary axis `Minimum="0"` and `Maximum="100"`.

### Stochastic

The inherited `Stroke` and `StrokeWidth` style the `%D` line.

| Property | Description | Default |
|---|---|---|
| `KPeriod` | Smoothing period of `%K` | `3` |
| `DPeriod` | Smoothing period of `%D` | `5` |
| `PeriodLineStroke`, `PeriodLineWidth` | `%K` line | `#F4890B`, `2` |
| `UpperStroke`, `UpperStrokeWidth` | Overbought line | `#C15146`, `2` |
| `LowerStroke`, `LowerStrokeWidth` | Oversold line | `#90A74F`, `2` |
| `OverBought`, `OverSold` | Thresholds | `80`, `20` |
| `ShowZones` | Draws the threshold lines | `true` |

```xaml
<chart:StochasticTechnicalIndicator SeriesName="OHLC"
                                    YAxisName="stochasticAxis"
                                    Period="14"
                                    KPeriod="3"
                                    DPeriod="5"
                                    OverBought="80"
                                    OverSold="20" />
```

## Troubleshooting

- **Indicator draws on the wrong scale:** Oscillators need their own `NumericalAxis`. Set `YAxisName` to its `Name`.
- **Nothing renders:** Check that `SeriesName` equals the series `Name`, or that all of `ItemsSource`, `XBindingPath`, `Open`, `High`, `Low` and `Close` are set.
- **`ValueType` compile error:** Use `IndicatorValueType.Close`.
- **Too few points:** The indicator needs at least `Period` data points.

## Related Topics

- [financial-charts.md](financial-charts.md) - Candle and OHLC series
- [axis-configuration.md](axis-configuration.md) - Multiple axes
