import React from 'react';
import { Settings, Package, Printer, DollarSign, FileText } from 'lucide-react';

function Section({ title, icon, children }) {
    return (
        <div className="border-b border-gray-100 last:border-0">
            <div className="px-4 py-2.5 bg-gray-50 flex items-center gap-2 sticky top-0">
                {icon}
                <span className="text-xs font-semibold text-gray-600 uppercase tracking-wider">{title}</span>
            </div>
            <div className="px-4 py-3 space-y-3">
                {children}
            </div>
        </div>
    );
}

function Field({ label, type = 'text', value, onChange, suffix, options, step, min, max }) {
    if (type === 'select') {
        return (
            <div>
                <label className="block text-xs font-medium text-gray-500 mb-1">{label}</label>
                <select
                    value={value || ''}
                    onChange={(e) => onChange(e.target.value)}
                    className="w-full px-2.5 py-1.5 bg-white border border-gray-200 rounded-lg text-sm focus:ring-1 focus:ring-blue-500 focus:border-blue-500 outline-none"
                >
                    {options.map((opt) => (
                        <option key={opt.value} value={opt.value}>
                            {opt.label}
                        </option>
                    ))}
                </select>
            </div>
        );
    }

    if (type === 'textarea') {
        return (
            <div>
                <label className="block text-xs font-medium text-gray-500 mb-1">{label}</label>
                <textarea
                    value={value || ''}
                    onChange={(e) => onChange(e.target.value)}
                    rows={3}
                    className="w-full px-2.5 py-1.5 bg-white border border-gray-200 rounded-lg text-sm focus:ring-1 focus:ring-blue-500 focus:border-blue-500 outline-none resize-none"
                />
            </div>
        );
    }

    return (
        <div>
            <label className="block text-xs font-medium text-gray-500 mb-1">{label}</label>
            <div className="relative">
                <input
                    type={type}
                    value={value ?? ''}
                    onChange={(e) => {
                        const raw = e.target.value;
                        if (type === 'number') {
                            // Allow empty field visually but send 0 to backend
                            const v = raw === '' ? 0 : parseFloat(raw);
                            onChange(isNaN(v) ? 0 : v);
                        } else {
                            onChange(raw);
                        }
                    }}
                    step={step}
                    min={min}
                    max={max}
                    className={`w-full px-2.5 py-1.5 bg-white border border-gray-200 rounded-lg text-sm focus:ring-1 focus:ring-blue-500 focus:border-blue-500 outline-none ${suffix ? 'pr-12' : ''}`}
                />
                {suffix && (
                    <span className="absolute right-2.5 top-1/2 -translate-y-1/2 text-xs text-gray-400">
                        {suffix}
                    </span>
                )}
            </div>
        </div>
    );
}

export default function ParametersPanel({ project, onChange }) {
    return (
        <div className="divide-y divide-gray-100">
            {/* Project Info */}
            <Section title="Проект" icon={<FileText className="w-3.5 h-3.5 text-gray-500" />}>
                <Field
                    label="Клиент"
                    value={project.client_name}
                    onChange={(v) => onChange('client_name', v)}
                />
                <Field
                    label="Контакт"
                    value={project.client_contact}
                    onChange={(v) => onChange('client_contact', v)}
                />
                <Field
                    label="Заметки"
                    type="textarea"
                    value={project.notes}
                    onChange={(v) => onChange('notes', v)}
                />
            </Section>

            {/* Technology & Material */}
            <Section title="Технология и материал" icon={<Settings className="w-3.5 h-3.5 text-gray-500" />}>
                <Field
                    label="Технология"
                    type="select"
                    value={project.technology}
                    onChange={(v) => onChange('technology', v)}
                    options={[
                        { value: 'FDM', label: 'FDM (наплавление)' },
                        { value: 'SLA', label: 'SLA (стереолитография)' },
                        { value: 'SLS', label: 'SLS (лазерное спекание)' },
                        { value: 'METAL', label: 'Металлическая печать' },
                    ]}
                />
                <Field
                    label="Материал"
                    type="select"
                    value={project.material_name}
                    onChange={(v) => onChange('material_name', v)}
                    options={[
                        { value: 'PLA', label: 'PLA' },
                        { value: 'ABS', label: 'ABS' },
                        { value: 'PETG', label: 'PETG' },
                        { value: 'TPU', label: 'TPU' },
                        { value: 'NYLON', label: 'Nylon' },
                        { value: 'RESIN', label: 'Смола (Resin)' },
                    ]}
                />
                <div className="grid grid-cols-2 gap-2">
                    <Field
                        label="Плотность"
                        type="number"
                        value={project.material_density}
                        onChange={(v) => onChange('material_density', v)}
                        suffix="г/см³"
                        step="0.01"
                        min="0"
                    />
                    <Field
                        label="Цена материала"
                        type="number"
                        value={project.material_price}
                        onChange={(v) => onChange('material_price', v)}
                        suffix="/кг"
                        step="1"
                        min="0"
                    />
                </div>
                <Field
                    label="Коэфф. расхода (отходы)"
                    type="number"
                    value={project.material_waste}
                    onChange={(v) => onChange('material_waste', v)}
                    step="0.01"
                    min="1"
                />
            </Section>

            {/* Print Parameters */}
            <Section title="Параметры печати" icon={<Printer className="w-3.5 h-3.5 text-gray-500" />}>
                <div className="grid grid-cols-2 gap-2">
                    <Field
                        label="Заполнение"
                        type="number"
                        value={project.infill_percent}
                        onChange={(v) => onChange('infill_percent', v)}
                        suffix="%"
                        step="5"
                        min="0"
                        max="100"
                    />
                    <Field
                        label="Поддержки"
                        type="number"
                        value={project.support_percent}
                        onChange={(v) => onChange('support_percent', v)}
                        suffix="%"
                        step="5"
                        min="0"
                        max="100"
                    />
                </div>
                <Field
                    label="Время печати"
                    type="number"
                    value={project.print_time_hours}
                    onChange={(v) => onChange('print_time_hours', v)}
                    suffix="ч"
                    step="0.5"
                    min="0"
                />
                <Field
                    label="Постобработка"
                    type="number"
                    value={project.post_processing_hours}
                    onChange={(v) => onChange('post_processing_hours', v)}
                    suffix="ч"
                    step="0.5"
                    min="0"
                />
                <Field
                    label="Моделирование"
                    type="number"
                    value={project.modeling_hours}
                    onChange={(v) => onChange('modeling_hours', v)}
                    suffix="ч"
                    step="0.5"
                    min="0"
                />
            </Section>

            {/* Economics */}
            <Section title="Экономика" icon={<DollarSign className="w-3.5 h-3.5 text-gray-500" />}>
                <div className="grid grid-cols-2 gap-2">
                    <Field
                        label="Количество"
                        type="number"
                        value={project.quantity}
                        onChange={(v) => onChange('quantity', Math.max(1, parseInt(v) || 1))}
                        suffix="шт"
                        min="1"
                        step="1"
                    />
                    <Field
                        label="Тип заказа"
                        type="select"
                        value={project.is_batch}
                        onChange={(v) => onChange('is_batch', parseInt(v))}
                        options={[
                            { value: 0, label: 'Штучно' },
                            { value: 1, label: 'Серия' },
                        ]}
                    />
                </div>
                <div className="grid grid-cols-2 gap-2">
                    <Field
                        label="Наценка"
                        type="number"
                        value={project.markup_coefficient}
                        onChange={(v) => onChange('markup_coefficient', v)}
                        suffix="×"
                        step="0.1"
                        min="1"
                    />
                    <Field
                        label="Брак"
                        type="number"
                        value={project.defect_rate}
                        onChange={(v) => onChange('defect_rate', v)}
                        suffix="%"
                        step="1"
                        min="0"
                    />
                </div>
                <div className="grid grid-cols-2 gap-2">
                    <Field
                        label="Налог"
                        type="number"
                        value={project.tax_rate}
                        onChange={(v) => onChange('tax_rate', v)}
                        suffix="%"
                        step="1"
                        min="0"
                    />
                    <Field
                        label="Амортизация"
                        type="number"
                        value={project.depreciation_rate}
                        onChange={(v) => onChange('depreciation_rate', v)}
                        suffix="/ч"
                        step="10"
                        min="0"
                    />
                </div>
                <div className="grid grid-cols-2 gap-2">
                    <Field
                        label="Электроэнергия"
                        type="number"
                        value={project.electricity_cost}
                        onChange={(v) => onChange('electricity_cost', v)}
                        suffix="/кВт·ч"
                        step="0.5"
                        min="0"
                    />
                    <Field
                        label="Потребление"
                        type="number"
                        value={project.electricity_consumption}
                        onChange={(v) => onChange('electricity_consumption', v)}
                        suffix="кВт·ч/ч"
                        step="0.05"
                        min="0"
                    />
                </div>
                <Field
                    label="Стоимость работы"
                    type="number"
                    value={project.hourly_rate}
                    onChange={(v) => onChange('hourly_rate', v)}
                    suffix="/ч"
                    step="50"
                    min="0"
                />
                <div className="grid grid-cols-2 gap-2">
                    <Field
                        label="Валюта"
                        type="select"
                        value={project.currency}
                        onChange={(v) => onChange('currency', v)}
                        options={[
                            { value: 'RUB', label: '₽ RUB' },
                            { value: 'USD', label: '$ USD' },
                            { value: 'EUR', label: '€ EUR' },
                            { value: 'KZT', label: '₸ KZT' },
                        ]}
                    />
                    <Field
                        label="Язык"
                        type="select"
                        value={project.language}
                        onChange={(v) => onChange('language', v)}
                        options={[
                            { value: 'ru', label: 'Русский' },
                            { value: 'en', label: 'English' },
                        ]}
                    />
                </div>
            </Section>
        </div>
    );
}
