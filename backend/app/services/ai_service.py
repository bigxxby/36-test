"""
AI service for generating product descriptions and commercial texts.
Uses a built-in template-based approach with optional OpenAI integration.
"""

import os
import logging
import httpx

logger = logging.getLogger(__name__)

OPENAI_API_KEY = os.getenv("OPENAI_API_KEY", "")


def generate_description(project) -> dict:
    """
    Generate AI description and commercial text for a project.
    Falls back to template-based generation if no API key is set.
    """
    # Gather project info
    tech = project.technology or "FDM"
    material = project.material_name or "PLA"
    dims = ""
    if project.dimension_x and project.dimension_y and project.dimension_z:
        dims = f"{project.dimension_x}×{project.dimension_y}×{project.dimension_z} мм"

    volume = f"{project.volume:.1f} см³" if project.volume else "не определён"
    weight = f"{project.calc_weight:.1f} г" if project.calc_weight else "не определён"
    price = f"{project.calc_price_per_unit:.2f}" if project.calc_price_per_unit else "не рассчитана"
    total = f"{project.calc_price_total:.2f}" if project.calc_price_total else "не рассчитана"
    qty = project.quantity or 1
    currency = project.currency or "RUB"
    title = project.title or "Деталь"
    infill = project.infill_percent or 20

    if OPENAI_API_KEY:
        try:
            return _generate_with_openai(project, tech, material, dims, volume, weight, price, total, qty, currency, title, infill)
        except Exception as e:
            logger.error(f"OpenAI generation failed: {e}, falling back to template")

    return _generate_template(tech, material, dims, volume, weight, price, total, qty, currency, title, infill)


def _generate_template(tech, material, dims, volume, weight, price, total, qty, currency, title, infill) -> dict:
    """Template-based description generation"""

    tech_desc = {
        "FDM": "методом послойного наплавления (FDM)",
        "SLA": "методом стереолитографии (SLA)",
        "SLS": "методом селективного лазерного спекания (SLS)",
        "METAL": "методом металлической 3D-печати",
    }.get(tech.upper(), f"по технологии {tech}")

    material_props = {
        "PLA": "экологичный биоразлагаемый пластик с хорошей детализацией",
        "ABS": "прочный термопластик, устойчивый к ударам и температуре",
        "PETG": "прочный и химически стойкий материал с хорошей адгезией слоёв",
        "TPU": "гибкий эластомер с высокой износостойкостью",
        "NYLON": "высокопрочный инженерный полимер",
        "RESIN": "фотополимерная смола с высокой детализацией поверхности",
    }.get(material.upper(), f"материал {material}")

    description = f"""## Техническое описание

**Название:** {title}
**Технология производства:** {tech_desc}
**Материал:** {material} — {material_props}
**Габариты:** {dims if dims else 'определяются после загрузки модели'}
**Объём модели:** {volume}
**Вес детали:** {weight}
**Заполнение:** {infill}%
**Количество:** {qty} шт.

Деталь изготавливается {tech_desc} из материала {material}. {"Высокий уровень заполнения обеспечивает повышенную прочность." if infill > 50 else "Оптимальный уровень заполнения обеспечивает баланс прочности и экономичности." if infill > 20 else "Экономичный уровень заполнения подходит для прототипов и декоративных изделий."}"""

    commercial_text = f"""### Коммерческое предложение

Предлагаем изготовление детали «{title}» {tech_desc}.

**Характеристики:**
- Материал: {material} ({material_props})
- Габариты: {dims if dims else 'по 3D-модели'}
- Вес: {weight}
- Количество: {qty} шт.

**Стоимость:**
- Цена за единицу: **{price} {currency}**
- Итого за {qty} шт.: **{total} {currency}**

Стоимость включает материалы, печать, постобработку и контроль качества.
Срок изготовления зависит от текущей загрузки производства.

Готовы обсудить индивидуальные условия при серийном заказе."""

    return {
        "description": description,
        "commercial_text": commercial_text,
    }


def _generate_with_openai(project, tech, material, dims, volume, weight, price, total, qty, currency, title, infill) -> dict:
    """Generate using OpenAI API"""
    system_msg = "Ты — технический писатель в компании 3D-печати. Отвечай строго в заданном формате."

    prompt = f"""Сгенерируй два текста на русском языке для детали, изготовленной 3D-печатью.

Данные детали:
- Название: {title}
- Технология: {tech}
- Материал: {material}
- Габариты: {dims}
- Объём: {volume}
- Вес: {weight}
- Заполнение: {infill}%
- Цена за шт: {price} {currency}
- Количество: {qty} шт.
- Итого: {total} {currency}

ОБЯЗАТЕЛЬНЫЙ формат ответа (используй ТОЧНО эти разделители):

---ОПИСАНИЕ---
Напиши техническое описание детали (5-8 предложений). Укажи технологию, материал, габариты, вес, область применения.

---КОММЕРЧЕСКОЕ---
Напиши короткое продающее коммерческое предложение для клиента. Укажи стоимость, сроки, преимущества."""

    response = httpx.post(
        "https://api.openai.com/v1/chat/completions",
        headers={
            "Authorization": f"Bearer {OPENAI_API_KEY}",
            "Content-Type": "application/json",
        },
        json={
            "model": "gpt-3.5-turbo",
            "messages": [
                {"role": "system", "content": system_msg},
                {"role": "user", "content": prompt},
            ],
            "max_tokens": 1200,
            "temperature": 0.7,
        },
        timeout=30.0,
    )
    response.raise_for_status()
    data = response.json()
    text = data["choices"][0]["message"]["content"]

    # Parse response with multiple possible separators
    desc = text
    commercial = ""

    for sep in ["---КОММЕРЧЕСКОЕ---", "КОММЕРЧЕСКОЕ:", "КОММЕРЧЕСКИЙ ТЕКСТ:", "---COMMERCIAL---"]:
        if sep in text:
            parts = text.split(sep, 1)
            desc = parts[0]
            commercial = parts[1].strip()
            break

    # Clean description from separator
    for prefix in ["---ОПИСАНИЕ---", "ОПИСАНИЕ:"]:
        desc = desc.replace(prefix, "")
    desc = desc.strip()

    return {
        "description": desc,
        "commercial_text": commercial,
    }
