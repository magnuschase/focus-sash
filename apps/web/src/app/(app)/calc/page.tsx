import type { Metadata } from 'next';
import { DamageCalculator } from '@/components/Calc/DamageCalculator';

export const metadata: Metadata = { title: 'Damage Calculator' };

const CalcPage = () => <DamageCalculator />;

export default CalcPage;
