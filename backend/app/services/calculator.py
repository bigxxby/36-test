"""
Service for calculating manufacturing costs based on model analysis and parameters.
"""

from ..models import Project
import logging

logger = logging.getLogger(__name__)


def calculate_costs(project: Project) -> dict:
    """
    Calculate all manufacturing costs based on project parameters.

    Returns dict with all calculated values.
    """
    # Base parameters
    volume = project.volume or 0  # cm³
    density = project.material_density or 1.24  # g/cm³
    material_price_per_kg = project.material_price or 25.0
    waste_coeff = project.material_waste or 1.1
    infill = (project.infill_percent or 20.0) / 100.0
    support = (project.support_percent or 10.0) / 100.0

    print_time = project.print_time_hours or 0.0
    post_time = project.post_processing_hours or 0.0
    modeling_time = project.modeling_hours or 0.0

    quantity = max(project.quantity or 1, 1)
    markup = project.markup_coefficient or 2.0
    defect_rate = (project.defect_rate or 5.0) / 100.0
    tax_rate = (project.tax_rate or 20.0) / 100.0
    depreciation_per_hour = project.depreciation_rate or 50.0
    elec_cost_per_kwh = project.electricity_cost or 5.0
    elec_consumption = project.electricity_consumption or 0.3  # kWh per print hour
    hourly_rate = project.hourly_rate or 500.0

    # === Calculations ===

    # Effective volume considering infill and supports
    effective_volume = volume * (infill + support) * waste_coeff

    # Weight in grams
    weight = effective_volume * density

    # Material cost (price per kg → per gram)
    material_cost = (weight / 1000.0) * material_price_per_kg

    # Estimate print time if not manually set but volume is known
    if print_time <= 0 and volume > 0:
        # Rough estimate: ~10 cm³/hour for FDM
        tech = (project.technology or "FDM").upper()
        if tech == "SLA":
            print_time = volume / 20.0  # SLA is faster per layer
        elif tech == "METAL":
            print_time = volume / 5.0  # Metal is slower
        else:  # FDM
            print_time = volume / 10.0

    # Total production time per unit
    total_time = print_time + post_time

    # Electricity cost
    electricity_cost = print_time * elec_consumption * elec_cost_per_kwh

    # Depreciation cost
    depreciation_cost = total_time * depreciation_per_hour

    # Labor cost (modeling + post-processing)
    labor_cost = (modeling_time + post_time) * hourly_rate

    # If batch, spread modeling cost across units
    if project.is_batch and quantity > 1:
        labor_cost_per_unit = (post_time * hourly_rate) + (modeling_time * hourly_rate / quantity)
    else:
        labor_cost_per_unit = labor_cost

    # Base cost per unit (себестоимость)
    base_cost = material_cost + electricity_cost + depreciation_cost + labor_cost_per_unit

    # Defect adjustment
    defect_cost = base_cost * defect_rate

    # Cost with defects
    cost_with_defects = base_cost + defect_cost

    # Profit (markup)
    profit = cost_with_defects * (markup - 1.0)

    # Price before tax
    price_before_tax = cost_with_defects + profit

    # Tax
    tax = price_before_tax * tax_rate

    # Final price per unit
    price_per_unit = price_before_tax + tax

    # Total price for batch
    price_total = price_per_unit * quantity

    result = {
        "calc_weight": round(weight, 2),
        "calc_material_cost": round(material_cost, 2),
        "calc_print_time_total": round(total_time, 2),
        "calc_electricity_cost": round(electricity_cost, 2),
        "calc_depreciation_cost": round(depreciation_cost, 2),
        "calc_labor_cost": round(labor_cost_per_unit, 2),
        "calc_defect_cost": round(defect_cost, 2),
        "calc_base_cost": round(base_cost, 2),
        "calc_profit": round(profit, 2),
        "calc_tax": round(tax, 2),
        "calc_price_per_unit": round(price_per_unit, 2),
        "calc_price_total": round(price_total, 2),
    }

    logger.info(f"Calculation complete for project {project.id}: price_per_unit={price_per_unit:.2f}")
    return result
