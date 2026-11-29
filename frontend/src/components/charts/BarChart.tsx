import { formatCurrency, formatCount } from '@/lib/format';
import { Bar, BarChart as RechartsBarChart, CartesianGrid, Tooltip, XAxis, YAxis } from 'recharts';

export interface ChartDatum {
  label: string;
  value: number;
}

export interface BarChartProps {
  data: ChartDatum[];
  valueLabel: string;
  ariaLabel: string;
  formatValue?: (value: number) => string;
  formatAxisValue?: (value: number) => string;
  color?: string;
}

export function BarChart({
  data,
  valueLabel,
  ariaLabel,
  formatValue = formatCount,
  formatAxisValue,
  color = '#2563eb',
}: BarChartProps) {
  const axisFormatter = formatAxisValue ?? ((value: number) => formatCurrency(value, 'KES'));

  return (
    <div>
      <div className="app-scrollbar w-full overflow-x-auto" role="img" aria-label={ariaLabel}>
        <div className="min-w-[640px]">
          <RechartsBarChart
            width={720}
            height={260}
            data={data}
            margin={{ top: 8, right: 16, bottom: 8, left: 8 }}
          >
            <CartesianGrid stroke="#e2e8f0" vertical={false} />
            <XAxis
              dataKey="label"
              tick={{ fill: '#64748b', fontSize: 11 }}
              tickLine={false}
              axisLine={{ stroke: '#e2e8f0' }}
              interval="preserveStartEnd"
            />
            <YAxis
              tick={{ fill: '#64748b', fontSize: 11 }}
              tickLine={false}
              axisLine={false}
              width={84}
              tickFormatter={(value) => axisFormatter(Number(value))}
            />
            <Tooltip
              cursor={{ fill: 'rgba(148, 163, 184, 0.12)' }}
              formatter={(value) => [formatValue(Number(value)), valueLabel]}
            />
            <Bar dataKey="value" fill={color} radius={[4, 4, 0, 0]} maxBarSize={44} />
          </RechartsBarChart>
        </div>
      </div>

      <table className="sr-only">
        <caption>{ariaLabel}</caption>
        <thead>
          <tr>
            <th scope="col">Period</th>
            <th scope="col">{valueLabel}</th>
          </tr>
        </thead>
        <tbody>
          {data.map((item) => (
            <tr key={item.label}>
              <th scope="row">{item.label}</th>
              <td>{formatValue(item.value)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
