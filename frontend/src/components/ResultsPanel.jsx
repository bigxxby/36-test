import React from 'react';
import { Calculator, TrendingUp, Package, Zap, Wrench, AlertTriangle, Receipt, Scale, Clock } from 'lucide-react';

function CostRow({ label, value, currency, highlight, icon, indent }) {
    return (
        <div className={`flex items-center justify-between py-1.5 ${highlight ? 'bg-blue-50 -mx-4 px-4 rounded' : ''} ${indent ? 'pl-3' : ''}`}>
            <div className="flex items-center gap-2">
                {icon && <span className="text-gray-400">{icon}</span>}
                <span className={`text-sm ${highlight ? 'font-semibold text-gray-900' : 'text-gray-600'}`}>
                    {label}
                </span>
            </div>
            <span className={`text-sm font-mono ${highlight ? 'font-bold text-blue-600 text-base' : 'text-gray-900'}`}>
                {value != null ? (typeof value === 'number' ? value.toFixed(2) : value) : '—'}
                {value != null && currency && <span className="text-xs text-gray-400 ml-1">{currency}</span>}
            </span>
        </div>
    );
}

function Section({ title, children }) {
    return (
        <div className="mb-4">
            <h4 className="text-xs font-semibold text-gray-400 uppercase tracking-wider mb-2">{title}</h4>
            <div className="space-y-0.5">
                {children}
            </div>
        </div>
    );
}

export default function ResultsPanel({ project }) {
    const c = (sym) => {
        const map = {
            'RUB': '₽',
            'USD': '$',
            'EUR': '€',
            'KZT': '₸',
        };
        return map[project.currency] || project.currency;
    };

    const currency = c();
    const hasCalc = project.calc_price_per_unit != null;

    if (!hasCalc) {
        return (
            <div className="h-full flex items-center justify-center p-8">
                <div className="text-center">
                    <Calculator className="w-12 h-12 text-gray-300 mx-auto mb-3" />
                    <p className="text-gray-500 text-sm font-medium">Расчёт стоимости</p>
                    <p className="text-gray-400 text-xs mt-1">
                        Задайте параметры производства и сохраните проект для расчёта
                    </p>
                </div>
            </div>
        );
    }

    // Calculate material consumption in grams
    const materialConsumption = project.calc_weight || 0;

    // Calculate percentages for breakdown chart
    const total = project.calc_price_per_unit || 1;
    const breakdown = [
        { label: 'Материал', value: project.calc_material_cost, color: 'bg-blue-500' },
        { label: 'Электроэнергия', value: project.calc_electricity_cost, color: 'bg-yellow-500' },
        { label: 'Амортизация', value: project.calc_depreciation_cost, color: 'bg-orange-500' },
        { label: 'Работа', value: project.calc_labor_cost, color: 'bg-green-500' },
        { label: 'Брак', value: project.calc_defect_cost, color: 'bg-red-400' },
        { label: 'Прибыль', value: project.calc_profit, color: 'bg-purple-500' },
        { label: 'Налог', value: project.calc_tax, color: 'bg-gray-500' },
    ].filter(item => item.value > 0);

    return (
        <div className="p-4">
            <div className="flex items-center gap-2 mb-4">
                <Calculator className="w-4 h-4 text-blue-600" />
                <h3 className="text-sm font-bold text-gray-900">Результат расчёта</h3>
            </div>

            {/* Price highlight */}
            <div className="bg-gradient-to-r from-blue-600 to-blue-700 rounded-xl p-4 mb-5 text-white">
                <div className="text-sm opacity-80 mb-1">Цена за единицу</div>
                <div className="text-3xl font-bold">
                    {project.calc_price_per_unit?.toFixed(2)}
                    <span className="text-lg ml-1 opacity-80">{currency}</span>
                </div>
                <div className="mt-2 pt-2 border-t border-white/20">
                    <div className="flex justify-between">
                        <span className="text-sm opacity-80">Итого за партию ({project.quantity || 1} шт)</span>
                        <span className="text-lg font-bold">
                            {project.calc_price_total?.toFixed(2)} {currency}
                        </span>
                    </div>
                </div>
            </div>

            {/* Visual breakdown bar */}
            <div className="mb-5">
                <h4 className="text-xs font-semibold text-gray-400 uppercase tracking-wider mb-2">
                    Структура цены
                </h4>
                <div className="flex h-3 rounded-full overflow-hidden bg-gray-100 mb-2">
                    {breakdown.map((item, i) => (
                        <div
                            key={i}
                            className={`${item.color} transition-all`}
                            style={{ width: `${(item.value / total) * 100}%` }}
                            title={`${item.label}: ${item.value?.toFixed(2)} ${currency}`}
                        />
                    ))}
                </div>
                <div className="flex flex-wrap gap-x-3 gap-y-1">
                    {breakdown.map((item, i) => (
                        <div key={i} className="flex items-center gap-1">
                            <div className={`w-2 h-2 rounded-full ${item.color}`} />
                            <span className="text-xs text-gray-500">{item.label}</span>
                        </div>
                    ))}
                </div>
            </div>

            {/* Detailed breakdown */}
            <Section title="Физические параметры">
                <CostRow
                    label="Вес детали"
                    value={project.calc_weight}
                    currency="г"
                    icon={<Scale className="w-3.5 h-3.5" />}
                />
                <CostRow
                    label="Расход материала"
                    value={materialConsumption > 0 ? materialConsumption * (project.material_waste || 1.1) : null}
                    currency="г"
                    icon={<Package className="w-3.5 h-3.5" />}
                />
                <CostRow
                    label="Объём"
                    value={project.volume}
                    currency="см³"
                />
                <CostRow
                    label="Время производства"
                    value={project.calc_print_time_total}
                    currency="ч"
                    icon={<Clock className="w-3.5 h-3.5" />}
                />
            </Section>

            <Section title="Себестоимость">
                <CostRow
                    label="Материал"
                    value={project.calc_material_cost}
                    currency={currency}
                    icon={<Package className="w-3.5 h-3.5" />}
                />
                <CostRow
                    label="Электроэнергия"
                    value={project.calc_electricity_cost}
                    currency={currency}
                    icon={<Zap className="w-3.5 h-3.5" />}
                />
                <CostRow
                    label="Амортизация"
                    value={project.calc_depreciation_cost}
                    currency={currency}
                    icon={<Wrench className="w-3.5 h-3.5" />}
                />
                <CostRow
                    label="Работа (подготовка)"
                    value={project.calc_labor_cost}
                    currency={currency}
                />
                <div className="border-t border-gray-100 my-1" />
                <CostRow
                    label="Итого себестоимость"
                    value={project.calc_base_cost}
                    currency={currency}
                    highlight
                />
            </Section>

            <Section title="Надбавки">
                <CostRow
                    label="Брак"
                    value={project.calc_defect_cost}
                    currency={currency}
                    icon={<AlertTriangle className="w-3.5 h-3.5" />}
                />
                <CostRow
                    label={`Прибыль (×${project.markup_coefficient})`}
                    value={project.calc_profit}
                    currency={currency}
                    icon={<TrendingUp className="w-3.5 h-3.5" />}
                />
                <CostRow
                    label={`Налог (${project.tax_rate}%)`}
                    value={project.calc_tax}
                    currency={currency}
                    icon={<Receipt className="w-3.5 h-3.5" />}
                />
            </Section>

            <div className="border-t-2 border-gray-200 pt-3 mt-3">
                <CostRow
                    label="Цена за 1 шт"
                    value={project.calc_price_per_unit}
                    currency={currency}
                    highlight
                />
                <CostRow
                    label={`Итого за партию (${project.quantity || 1} шт)`}
                    value={project.calc_price_total}
                    currency={currency}
                    highlight
                />
            </div>
        </div>
    );
}
