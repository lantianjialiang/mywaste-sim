import { Cell, Pie, PieChart, ResponsiveContainer } from 'recharts';
import { categories, type Composition } from '../data/schema';
import { useCopy, label } from '../i18n';
import { materialColors } from '../poster/theme';

export function CompositionChart({ composition }: { composition: Composition }) {
  const { lang } = useCopy();
  const data = categories.map(key => ({ name: label(lang, key), amount: composition[key] }));
  return <div className="composition-plot" aria-hidden="true" data-testid="composition-chart">
    <ResponsiveContainer width="100%" height="100%" minWidth={1}>
      <PieChart><Pie rootTabIndex={-1} data={data} dataKey="amount" nameKey="name" innerRadius="56%" outerRadius="87%" isAnimationActive={false} stroke="#fff" strokeWidth={2}>
        {categories.map((key, index) => <Cell key={key} fill={materialColors[index]} />)}
      </Pie></PieChart>
    </ResponsiveContainer>
  </div>;
}

