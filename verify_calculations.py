#!/usr/bin/env python3
"""Independent Python cross-check of the Auto Loan vs. Lease & TCO Lab math.

The formulas below are written separately from app.js (plain Python, no JS) and
checked against closed-form expressions and hand-computed expectations.
Run:  python3 verify_calculations.py
Writes evidence/verification-results.json and evidence/live-compare-inputs.json.
"""
import json
import math
import os

HERE = os.path.dirname(os.path.abspath(__file__))
EVIDENCE = os.path.join(HERE, "evidence")
TERMS = [24, 36, 48, 60]
TCO_YEARS = 5

RESULTS = []
FAILS = []


def check(name, cond, detail=""):
    RESULTS.append({"name": name, "pass": bool(cond), "detail": detail})
    if not cond:
        FAILS.append((name, detail))


def close(a, b, tol=1e-9):
    if a is None or b is None:
        return a is b
    return abs(a - b) <= tol * max(1.0, abs(a), abs(b))


def check_close(name, got, expected, tol=1e-9):
    ok = close(got, expected, tol)
    check(name, ok, "got=%r expected=%r" % (got, expected))
    return ok


def check_eq(name, got, expected):
    ok = got == expected
    check(name, ok, "got=%r expected=%r" % (got, expected))
    return ok


def clamp(v, lo, hi):
    return min(hi, max(lo, v))


def f(v, d=0.0):
    try:
        x = float(v)
        return x if math.isfinite(x) else d
    except (TypeError, ValueError):
        return d


# ---------------------------------------------------------------------------
# Independent models (from the documented rules, not copied from JS)
# ---------------------------------------------------------------------------

def py_pmt(P, apr_pct, n):
    P = max(0.0, f(P))
    n = int(max(0, round(f(n))))
    if P <= 0 or n <= 0:
        return 0.0
    i = max(0.0, f(apr_pct)) / 1200.0
    if i == 0:
        return P / n
    return P * i / (1 - (1 + i) ** -n)


def py_balance_after(P, apr_pct, n, k):
    P = max(0.0, f(P))
    n = int(max(1, round(f(n, 1))))
    k = int(clamp(round(f(k)), 0, n))
    if P <= 0:
        return 0.0
    i = max(0.0, f(apr_pct)) / 1200.0
    if i == 0:
        return P * (1 - k / n)
    m = py_pmt(P, apr_pct, n)
    return max(0.0, P * (1 + i) ** k - m * ((1 + i) ** k - 1) / i)


def py_months_to_clear(B, apr_pct, payment):
    B = max(0.0, f(B))
    payment = max(0.0, f(payment))
    if B <= 0:
        return 0.0
    i = max(0.0, f(apr_pct)) / 1200.0
    if i == 0:
        return B / payment if payment > 0 else float("inf")
    if payment <= B * i:
        return float("inf")
    return -math.log(1 - B * i / payment) / math.log(1 + i)


def py_kr_auto_tax(cc, year_no):
    cc = max(0.0, f(cc))
    if cc <= 0:
        return 0.0
    per_cc = 80 if cc <= 1000 else (140 if cc <= 1600 else 200)
    y = max(1, int(round(f(year_no, 1))))
    red = min(0.5, 0.05 * max(0, y - 2))
    tax = cc * per_cc * (1 - red) * 1.3
    return round(tax / 10.0) * 10.0


def _lv_defaults():
    return dict(price=35000000, term=48, residualPct=45, down=3500000, apr=5.5, leaseApr=6.5,
                leaseMonthly=0, rentMonthly=720000, rentIncludes=True, taxRate=7, taxDiscount=0,
                fees=450000, acqFee=0, dispFee=0, insurance=1100000, maint=600000, autotax=520000,
                returnRate=4)


def py_lv(raw, mode="ko"):
    inp = _lv_defaults()
    inp.update(raw or {})
    n = int(inp["term"]) if int(inp["term"]) in TERMS else 48
    price = max(0.0, f(inp["price"]))
    residual_pct = clamp(f(inp["residualPct"]), 0, 100)
    residual = price * residual_pct / 100.0
    down = max(0.0, f(inp["down"]))
    apr = clamp(f(inp["apr"]), 0, 30)
    lease_apr = clamp(f(inp["leaseApr"]), 0, 30)
    quoted = max(0.0, f(inp["leaseMonthly"]))
    rent_monthly = max(0.0, f(inp["rentMonthly"]))
    rent_inc = bool(inp.get("rentIncludes", True))
    tax_rate = clamp(f(inp["taxRate"]), 0, 30)
    tax_discount = 0.0 if mode == "en" else max(0.0, f(inp["taxDiscount"]))
    fees = max(0.0, f(inp["fees"]))
    acq_fee = max(0.0, f(inp["acqFee"])) if mode == "en" else 0.0
    disp_fee = max(0.0, f(inp["dispFee"])) if mode == "en" else 0.0
    insurance = max(0.0, f(inp["insurance"]))
    maint = max(0.0, f(inp["maint"]))
    autotax = max(0.0, f(inp["autotax"]))
    ret_pct = clamp(f(inp["returnRate"]), 0, 30)

    acq_tax = max(0.0, price * tax_rate / 100.0 - tax_discount)
    run_m = insurance / 12.0 + maint / 12.0 + autotax / 12.0
    g = (1 + ret_pct / 100.0) ** (1.0 / 12.0) - 1.0

    def finish(out, asset):
        total = sum(out)
        oc = 0.0
        for k, v in enumerate(out):
            if v != 0:
                oc += v * ((1 + g) ** (n - k) - 1)
        return {"total": total, "oc": oc, "asset": asset, "net": total + oc - asset}

    def zeros():
        return [0.0] * (n + 1)

    # cash
    out = zeros()
    out[0] = price + acq_tax + fees
    for k in range(1, n + 1):
        out[k] += run_m
    cash = finish(out, residual)
    cash.update(upfront=price + acq_tax + fees, monthlyPay=0.0)

    # loan
    total_cost = price + acq_tax + fees
    loan_upfront = min(down, total_cost)
    financed = max(0.0, total_cost - loan_upfront)
    loan_monthly = py_pmt(financed, apr, n)
    loan_interest = max(0.0, loan_monthly * n - financed)
    out = zeros()
    out[0] = loan_upfront
    for k in range(1, n + 1):
        out[k] += loan_monthly + run_m
    loan = finish(out, residual)
    loan.update(upfront=loan_upfront, monthlyPay=loan_monthly)

    # lease
    down_lease = min(down, price)
    cap_cost = price + ((fees + acq_fee) if mode == "en" else 0.0) - down_lease
    if cap_cost < residual:
        cap_cost = residual
    mf = lease_apr / 2400.0
    dep = (cap_cost - residual) / n
    fin_fee = (cap_cost + residual) * mf
    calc_monthly = dep + fin_fee
    base_monthly = quoted if quoted > 0 else calc_monthly
    lease_monthly = base_monthly * (1 + tax_rate / 100.0) if mode == "en" else base_monthly

    out = zeros()
    out[0] = down_lease
    for k in range(1, n + 1):
        out[k] += lease_monthly + run_m
    out[n] += disp_fee
    lease_return = finish(out, 0.0)
    lease_return.update(upfront=down_lease, monthlyPay=lease_monthly)

    out = zeros()
    out[0] = down_lease
    for k in range(1, n + 1):
        out[k] += lease_monthly + run_m
    out[n] += residual
    lease_buyout = finish(out, residual)
    lease_buyout.update(upfront=down_lease, monthlyPay=lease_monthly)

    # long-term rental
    deposit = down
    rent_run = (0.0 if rent_inc else (insurance / 12.0 + autotax / 12.0)) + maint / 12.0
    out = zeros()
    out[0] = deposit
    for k in range(1, n + 1):
        out[k] += rent_monthly + rent_run
    out[n] -= deposit
    rent = finish(out, 0.0)
    rent.update(upfront=deposit, monthlyPay=rent_monthly)

    options = {"cash": cash, "loan": loan, "leaseReturn": lease_return, "leaseBuyout": lease_buyout, "rent": rent}
    order = ["cash", "loan", "leaseReturn", "leaseBuyout", "rent"]
    rank = ["cash", "loan", "leaseReturn", "rent"]
    sorted_keys = sorted(rank, key=lambda k: options[k]["net"])
    best, second = sorted_keys[0], sorted_keys[1]
    diff = options[second]["net"] - options[best]["net"]
    return {
        "n": n, "residual": residual, "acqTax": acq_tax, "runM": run_m,
        "financed": financed, "loanInterest": loan_interest,
        "totalCost": total_cost, "downLease": down_lease, "deposit": deposit,
        "lease": {"capCost": cap_cost, "dep": dep, "finFee": fin_fee, "calcMonthly": calc_monthly,
                  "monthlyBase": base_monthly, "monthly": lease_monthly, "mf": mf},
        "options": options, "best": best, "second": second, "diff": diff,
    }


def py_tco(raw, lv_raw, mode="ko"):
    inp = dict(price=35000000, down=3500000, finance="loan", apr=5.5, term=48, d1=18, d2=11,
               fuel=2100000, insurance=1100000, cc=1998, autoTaxAuto=True, autotax=519480,
               maint=600000, maintGrowth=8, returnExtra=0)
    inp.update(raw or {})
    lv = _lv_defaults()
    lv.update(lv_raw or {})

    price = max(0.0, f(inp["price"]))
    down = max(0.0, f(inp["down"]))
    finance = "cash" if inp["finance"] == "cash" else "loan"
    apr = clamp(f(inp["apr"]), 0, 30)
    term = int(inp["term"]) if int(inp["term"]) in TERMS else 48
    d1 = clamp(f(inp["d1"]), 0, 80)
    d2 = clamp(f(inp["d2"]), 0, 60)
    fuel = max(0.0, f(inp["fuel"]))
    insurance = max(0.0, f(inp["insurance"]))
    maint = max(0.0, f(inp["maint"]))
    maint_growth = clamp(f(inp["maintGrowth"]), 0, 50)
    cc = max(0.0, f(inp["cc"]))
    auto_tax_auto = bool(inp.get("autoTaxAuto", False))
    autotax_manual = max(0.0, f(inp["autotax"]))
    return_extra = max(0.0, f(inp["returnExtra"]))

    lv_tax_rate = clamp(f(lv["taxRate"]), 0, 30)
    lv_tax_disc = 0.0 if mode == "en" else max(0.0, f(lv["taxDiscount"]))
    lv_fees = max(0.0, f(lv["fees"]))
    lv_price = max(0.0, f(lv["price"]))
    lv_res_pct = clamp(f(lv["residualPct"]), 0, 100)
    lv_term = int(lv["term"]) if int(lv["term"]) in TERMS else 48
    lv_disp = max(0.0, f(lv["dispFee"])) if mode == "en" else 0.0

    acq_tax = max(0.0, price * lv_tax_rate / 100.0 - lv_tax_disc)
    total_cost = price + acq_tax + lv_fees
    upfront = total_cost if finance == "cash" else min(down, total_cost)
    financed = 0.0 if finance == "cash" else max(0.0, total_cost - upfront)
    monthly_pay = 0.0 if finance == "cash" else py_pmt(financed, apr, term)

    def tax_for_year(y):
        if auto_tax_auto and mode == "ko":
            return py_kr_auto_tax(cc, y)
        return autotax_manual

    i_m = apr / 1200.0
    bal = financed
    cum = {"outlays": upfront, "interest": 0.0, "fuel": 0.0, "ins": 0.0, "tax": 0.0, "maint": 0.0}
    rows = []
    for m in range(1, TCO_YEARS * 12 + 1):
        y = (m + 11) // 12
        if m <= term and financed > 0:
            intr = bal * i_m
            princ = monthly_pay - intr
            princ = max(0.0, min(bal, princ))
            bal = max(0.0, bal - princ)
            cum["interest"] += intr
            cum["outlays"] += monthly_pay
        maint_y = maint * (1 + maint_growth / 100.0) ** (y - 1)
        tax_y = tax_for_year(y)
        cum["fuel"] += fuel / 12.0
        cum["ins"] += insurance / 12.0
        cum["tax"] += tax_y / 12.0
        cum["maint"] += maint_y / 12.0
        cum["outlays"] += fuel / 12.0 + insurance / 12.0 + tax_y / 12.0 + maint_y / 12.0
        if m % 12 == 0:
            value = price * (1 - d1 / 100.0) * (1 - d2 / 100.0) ** (y - 1)
            rows.append({"year": y, "value": value, "dep": price - value, "interest": cum["interest"],
                         "fuel": cum["fuel"], "ins": cum["ins"], "tax": cum["tax"], "maint": cum["maint"],
                         "outlays": cum["outlays"],
                         "net": (price - value) + acq_tax + lv_fees + cum["interest"] + cum["fuel"] + cum["ins"] + cum["tax"] + cum["maint"]})

    ty = lv_term / 12.0
    contract_residual = lv_price * lv_res_pct / 100.0
    market = lv_price * (1 - d1 / 100.0) * (1 - d2 / 100.0) ** (ty - 1)
    return_cost = lv_disp + return_extra
    breakeven = contract_residual - return_cost
    bo_diff = market - breakeven
    if abs(bo_diff) <= max(1.0, lv_price * 0.001):
        verdict = "even"
    else:
        verdict = "buyout" if bo_diff > 0 else "return"
    return {
        "acqTax": acq_tax, "upfront": upfront, "financed": financed, "monthlyPay": monthly_pay,
        "rows": rows, "y3": rows[2], "y5": rows[4],
        "running5": rows[4]["fuel"] + rows[4]["ins"] + rows[4]["tax"] + rows[4]["maint"],
        "taxYear1": tax_for_year(1),
        "buyout": {"term": lv_term, "contractResidual": contract_residual, "marketAtEnd": market,
                   "returnCost": return_cost, "breakeven": breakeven, "diff": bo_diff, "verdict": verdict},
    }


def py_pp(raw):
    inp = dict(balance=20000000, rate=5.5, remain=36, feeRate=0.7, extra=5000000, mode="shorten",
               newRate=4.3, newFee=800000, etType="lease", etMonthly=720000, etElapsed=12,
               etTerm=48, etPenalty=30, etDep=0)
    inp.update(raw or {})
    B = max(0.0, f(inp["balance"]))
    rate = clamp(f(inp["rate"]), 0, 30)
    n = int(clamp(f(inp["remain"], 1), 1, 120))
    fee_rate = clamp(f(inp["feeRate"]), 0, 10)
    extra = clamp(f(inp["extra"]), 0, B)
    mode = "reduce" if inp["mode"] == "reduce" else "shorten"
    new_rate = clamp(f(inp["newRate"]), 0, 30)
    new_fee = max(0.0, f(inp["newFee"]))
    et_monthly = max(0.0, f(inp["etMonthly"]))
    et_term = int(clamp(f(inp["etTerm"], 1), 1, 120))
    et_elapsed = int(clamp(f(inp["etElapsed"]), 0, et_term))
    et_pen = clamp(f(inp["etPenalty"]), 0, 100)
    et_dep = max(0.0, f(inp["etDep"]))

    m0 = py_pmt(B, rate, n)
    int_before = max(0.0, m0 * n - B)
    fee = extra * fee_rate / 100.0
    B1 = max(0.0, B - extra)
    if mode == "shorten":
        if B1 <= 0:
            n1, m1, int_after = 0.0, 0.0, 0.0
        else:
            n1 = py_months_to_clear(B1, rate, m0)
            m1 = m0
            int_after = max(0.0, m0 * n1 - B1) if math.isfinite(n1) else int_before
    else:
        n1 = float(n)
        m1 = py_pmt(B1, rate, n)
        int_after = max(0.0, m1 * n - B1)
    saved = int_before - int_after
    net_saved = saved - fee

    m_new = py_pmt(B, new_rate, n)
    int_new = max(0.0, m_new * n - B)
    monthly_saving = m0 - m_new
    gross = int_before - int_new
    refi_net = gross - new_fee
    be = math.ceil(new_fee / monthly_saving) if monthly_saving > 1e-9 else None

    remaining = et_term - et_elapsed
    remain_pay = remaining * et_monthly
    penalty = remain_pay * et_pen / 100.0 + et_dep
    saved_by_exit = remain_pay - penalty
    loan_fee = B * fee_rate / 100.0
    return {"B": B, "B1": B1, "fee": fee, "m0": m0, "intBefore": int_before, "n1": n1, "m1": m1,
            "intAfter": int_after, "interestSaved": saved, "netSaved": net_saved, "mNew": m_new,
            "intNew": int_new, "monthlySaving": monthly_saving, "grossSaved": gross, "refiNet": refi_net,
            "be": be, "remaining": remaining, "remainPay": remain_pay, "penalty": penalty,
            "savedByExit": saved_by_exit, "loanPayoffFee": loan_fee}


# ---------------------------------------------------------------------------
# Live comparison cases (expected values recorded for the browser cross-check)
# ---------------------------------------------------------------------------

LIVE_CASES = []


def add_lv(name, raw, mode="ko"):
    r = py_lv(raw, mode)
    exp = {
        "n": r["n"], "residual": r["residual"], "acqTax": r["acqTax"],
        "financed": r["financed"], "loanInterest": r["loanInterest"],
        "lease.capCost": r["lease"]["capCost"], "lease.dep": r["lease"]["dep"],
        "lease.finFee": r["lease"]["finFee"], "lease.calcMonthly": r["lease"]["calcMonthly"],
        "lease.monthly": r["lease"]["monthly"], "lease.mf": r["lease"]["mf"],
    }
    for k in ["cash", "loan", "leaseReturn", "leaseBuyout", "rent"]:
        o = r["options"][k]
        exp["options.%s.upfront" % k] = o["upfront"]
        exp["options.%s.monthlyPay" % k] = o["monthlyPay"]
        exp["options.%s.total" % k] = o["total"]
        exp["options.%s.oc" % k] = o["oc"]
        exp["options.%s.asset" % k] = o["asset"]
        exp["options.%s.net" % k] = o["net"]
    exp["best"] = r["best"]
    exp["diff"] = r["diff"]
    LIVE_CASES.append({"kind": "lv", "name": name, "mode": mode, "inputs": raw or {}, "expected": exp})


def add_tco(name, raw, lv_raw=None, mode="ko"):
    r = py_tco(raw, lv_raw, mode)
    exp = {"acqTax": r["acqTax"], "upfront": r["upfront"], "financed": r["financed"], "monthlyPay": r["monthlyPay"],
           "taxYear1": r["taxYear1"], "running5": r["running5"],
           "y3.value": r["y3"]["value"], "y3.dep": r["y3"]["dep"], "y3.interest": r["y3"]["interest"],
           "y3.fuel": r["y3"]["fuel"], "y3.ins": r["y3"]["ins"], "y3.tax": r["y3"]["tax"], "y3.maint": r["y3"]["maint"],
           "y3.outlays": r["y3"]["outlays"], "y3.net": r["y3"]["net"],
           "y5.value": r["y5"]["value"], "y5.interest": r["y5"]["interest"], "y5.tax": r["y5"]["tax"],
           "y5.maint": r["y5"]["maint"], "y5.outlays": r["y5"]["outlays"], "y5.net": r["y5"]["net"],
           "buyout.contractResidual": r["buyout"]["contractResidual"], "buyout.marketAtEnd": r["buyout"]["marketAtEnd"],
           "buyout.returnCost": r["buyout"]["returnCost"], "buyout.breakeven": r["buyout"]["breakeven"],
           "buyout.diff": r["buyout"]["diff"], "buyout.verdict": r["buyout"]["verdict"]}
    LIVE_CASES.append({"kind": "tco", "name": name, "mode": mode, "inputs": raw or {}, "lv": lv_raw or {}, "expected": exp})


def add_pp(name, raw):
    r = py_pp(raw)
    exp = {"fee": r["fee"], "B1": r["B1"], "m0": r["m0"], "intBefore": r["intBefore"], "n1": r["n1"],
           "m1": r["m1"], "intAfter": r["intAfter"], "interestSaved": r["interestSaved"], "netSaved": r["netSaved"],
           "mNew": r["mNew"], "intNew": r["intNew"], "monthlySaving": r["monthlySaving"],
           "grossSaved": r["grossSaved"], "refiNet": r["refiNet"], "be": r["be"],
           "remainPay": r["remainPay"], "penalty": r["penalty"], "savedByExit": r["savedByExit"],
           "loanPayoffFee": r["loanPayoffFee"]}
    LIVE_CASES.append({"kind": "pp", "name": name, "inputs": raw or {}, "expected": exp})


# ---------------------------------------------------------------------------
# 1. Closed-form and identity checks
# ---------------------------------------------------------------------------

def run():
    # --- PMT / amortization ---
    P, apr, n = 10000000, 5.5, 48
    m = py_pmt(P, apr, n)
    i = apr / 1200.0
    pv = sum(m / (1 + i) ** k for k in range(1, n + 1))
    check_close("PMT: PV of 48 payments equals principal (10M @5.5%)", pv, P, 1e-9)
    check_close("PMT closed form 10M @5.5%/48", m, 10000000 * i / (1 - (1 + i) ** -48), 1e-12)
    check_close("Balance after 48 payments is 0", py_balance_after(P, apr, n, n), 0.0, 1e-6)
    check_close("Balance after 24 payments (10M @5.5%/48)", py_balance_after(P, apr, n, 24),
                P * (1 + i) ** 24 - m * ((1 + i) ** 24 - 1) / i, 1e-12)
    check_close("PMT 0% APR = P/n", py_pmt(1200000, 0, 24), 50000.0, 1e-12)
    check_close("PMT n=0 or P=0 is 0", py_pmt(1000000, 5, 0) + py_pmt(0, 5, 12), 0.0, 1e-12)
    # total interest = PMT*n - P (independent month-by-month simulation)
    bal_sim, tot_int = P, 0.0
    for _ in range(n):
        intr = bal_sim * i
        bal_sim -= (m - intr)
        tot_int += intr
    check_close("Loan total interest = sum of monthly interest = PMT*n - P", tot_int, m * n - P, 1e-6)

    # --- months to clear ---
    B1 = 15000000.0
    n1 = py_months_to_clear(B1, 5.5, m)
    check_close("monthsToClear: annuity of n1 months at payment m clears B1",
                m * (1 - (1 + i) ** -n1) / i, B1, 1e-9)
    check_close("monthsToClear 0% = B/payment", py_months_to_clear(1000000, 0, 100000), 10.0, 1e-12)
    check("monthsToClear payment <= interest is infinite", math.isinf(py_months_to_clear(10000000, 12, 50000)))

    # --- lease money factor ---
    lv = py_lv({}, "ko")
    check_close("Money factor = lease APR / 2400 (6.5% -> 0.0027083)", lv["lease"]["mf"], 6.5 / 2400, 1e-12)
    check_close("Lease finance fee = (cap+res)*MF", lv["lease"]["finFee"], (lv["lease"]["capCost"] + lv["residual"]) * 6.5 / 2400, 1e-9)
    check_close("Lease monthly = depreciation + finance fee", lv["lease"]["monthly"], (lv["lease"]["capCost"] - lv["residual"]) / 48 + lv["lease"]["finFee"], 1e-9)
    check_close("Lease cap cost (KR) = price - down", lv["lease"]["capCost"], 35000000 - 3500000, 1e-9)
    # KR lease has no tax added on the monthly payment; EN adds sales tax on monthly
    lv_en = py_lv({"acqFee": 695, "dispFee": 395}, "en")
    check_close("Lease monthly EN = calculated * (1 + sales tax)", lv_en["lease"]["monthly"], lv_en["lease"]["calcMonthly"] * 1.07, 1e-9)
    check_close("Lease monthly KO = calculated (no sales tax)", lv["lease"]["monthly"], lv["lease"]["calcMonthly"], 1e-9)
    check_close("Lease cap cost EN = price + fees + acq fee - down", lv_en["lease"]["capCost"], 35000000 + 450000 + 695 - 3500000, 1e-9)
    check_close("Lease return (EN) is higher than buyout net by the disposition fee", lv_en["options"]["leaseReturn"]["net"] - lv_en["options"]["leaseBuyout"]["net"], 395.0, 1e-9)
    check_close("Lease buyout net equals lease return net at fair residual (KR: no disposition fee)", lv["options"]["leaseBuyout"]["net"], lv["options"]["leaseReturn"]["net"], 1e-9)
    quoted = py_lv({"leaseMonthly": 500000}, "ko")
    check_close("Quoted lease payment overrides the calculation", quoted["lease"]["monthly"], 500000.0, 1e-12)

    # --- opportunity cost identity: single outflow at t=0 ---
    r_single = py_lv({"down": 0, "price": 1000000, "taxRate": 0, "fees": 0, "insurance": 0, "maint": 0, "autotax": 0,
                      "returnRate": 6, "term": 24, "leaseMonthly": 1, "leaseApr": 0, "residualPct": 0}, "ko")
    cash_oc = r_single["options"]["cash"]["oc"]
    check_close("Opportunity cost of 1M paid today for 24m at 6% = FV - 1M",
                cash_oc, 1000000 * ((1.06) ** 2 - 1), 1e-9)
    r_zero = py_lv({"returnRate": 0}, "ko")
    check_close("Opportunity cost is 0 when return rate is 0", r_zero["options"]["loan"]["oc"], 0.0, 1e-12)
    check_close("net = total + oc - asset (loan)", lv["options"]["loan"]["net"],
                lv["options"]["loan"]["total"] + lv["options"]["loan"]["oc"] - lv["options"]["loan"]["asset"], 1e-9)

    # --- cash total identity ---
    r = py_lv({}, "ko")
    run48 = (1100000 + 600000 + 520000) / 12 * 48
    check_close("Cash total = price + tax + fees + 48 months running", r["options"]["cash"]["total"],
                35000000 * 1.07 + 450000 + run48, 1e-6)
    check_close("Cash acquisition tax 7% of 35M = 2,450,000", r["acqTax"], 2450000.0, 1e-9)
    check_close("EV preset reduction: 7% of 35M - 1.4M = 1,050,000", py_lv({"taxDiscount": 1400000}, "ko")["acqTax"], 2450000 - 1400000, 1e-9)
    check_close("Tax reduction larger than tax clamps at 0", py_lv({"taxDiscount": 99999999}, "ko")["acqTax"], 0.0, 1e-9)
    check_close("EN mode ignores tax discount", py_lv({"taxDiscount": 1400000}, "en")["acqTax"], 2450000.0, 1e-9)
    check_close("Compact 4% of 35M = 1,400,000", py_lv({"taxRate": 4}, "ko")["acqTax"], 1400000.0, 1e-9)
    check_close("Down larger than total cost: financed = 0", py_lv({"down": 999000000}, "ko")["financed"], 0.0, 1e-9)
    check_close("APR 0: loan monthly = financed / n", py_lv({"apr": 0}, "ko")["options"]["loan"]["monthlyPay"], (35000000 * 1.07 + 450000 - 3500000) / 48, 1e-9)
    check_close("APR 0: loan interest = 0", py_lv({"apr": 0}, "ko")["loanInterest"], 0.0, 1e-9)
    check_eq("Invalid term falls back to 48", py_lv({"term": 99}, "ko")["n"], 48)
    check_close("Residual 100%: lease = finance fee only", py_lv({"residualPct": 100, "leaseApr": 6.5}, "ko")["lease"]["dep"], 0.0, 1e-9)
    check_close("Residual 0%: buyout asset 0", py_lv({"residualPct": 0}, "ko")["options"]["leaseBuyout"]["asset"], 0.0, 1e-9)

    # --- rental deposit is refunded ---
    rr = py_lv({"rentMonthly": 500000, "rentIncludes": True, "down": 1000000, "insurance": 0, "maint": 0, "autotax": 0}, "ko")
    check_close("Rental total = 48 * rent (deposit cancels)", rr["options"]["rent"]["total"], 48 * 500000, 1e-6)
    check("Rental opportunity cost includes the deposit tie-up (> payments only)",
          rr["options"]["rent"]["oc"] > 0)
    rr2 = py_lv({"rentMonthly": 500000, "rentIncludes": True, "down": 1000000, "insurance": 1200000, "maint": 0, "autotax": 600000}, "ko")
    check_close("Rent includes insurance & tax: running not added", rr2["options"]["rent"]["total"], 48 * 500000, 1e-6)
    rr3 = py_lv({"rentMonthly": 500000, "rentIncludes": False, "down": 0, "insurance": 1200000, "maint": 600000, "autotax": 600000}, "ko")
    check_close("Rent excludes: insurance + tax + maintenance added", rr3["options"]["rent"]["total"], 48 * 500000 + 4 * (1200000 + 600000 + 600000), 1e-6)

    # --- Korean vehicle tax ---
    check_close("KR auto tax 1998cc year1 = 519,480", py_kr_auto_tax(1998, 1), 519480.0, 1e-9)
    check_close("KR auto tax 1998cc year2 = same (no reduction yet)", py_kr_auto_tax(1998, 2), 519480.0, 1e-9)
    check_close("KR auto tax 1998cc year3 = -5% (493,510)", py_kr_auto_tax(1998, 3), round(519480 * 0.95 / 10) * 10, 1e-9)
    check_close("KR auto tax 1998cc year12 = -50% (259,740)", py_kr_auto_tax(1998, 12), 259740.0, 1e-9)
    check_close("KR auto tax 1998cc year20 capped at -50%", py_kr_auto_tax(1998, 20), 259740.0, 1e-9)
    check_close("KR auto tax 1000cc = 80*1000*1.3 = 104,000", py_kr_auto_tax(1000, 1), 104000.0, 1e-9)
    check_close("KR auto tax 1600cc = 140*1600*1.3 = 291,200", py_kr_auto_tax(1600, 1), 291200.0, 1e-9)
    check_close("KR auto tax 1601cc = 200*1601*1.3 = 416,260", py_kr_auto_tax(1601, 1), round(1601 * 200 * 1.3 / 10) * 10, 1e-9)
    check_close("KR auto tax cc 0 = 0", py_kr_auto_tax(0, 1), 0.0, 1e-9)

    # --- TCO ---
    t = py_tco({}, {}, "ko")
    check_close("TCO depreciation: 35M at 18%/11% -> year3 = 22,740,000",
                t["y3"]["value"], 35000000 * 0.82 * 0.89 ** 2, 1e-9)
    check_close("TCO depreciation: year5 = 18,012,6xx", t["y5"]["value"], 35000000 * 0.82 * 0.89 ** 4, 1e-9)
    check_close("TCO year3 net = depreciation + tax&fees + interest + running", t["y3"]["net"],
                (35000000 - t["y3"]["value"]) + t["acqTax"] + 450000 + t["y3"]["interest"] + t["y3"]["fuel"] + t["y3"]["ins"] + t["y3"]["tax"] + t["y3"]["maint"], 1e-6)
    bal3 = 0.0
    _b = t["financed"]; _i = 5.5 / 1200.0; _m = t["monthlyPay"]
    for _k in range(36):
        _in = _b * _i; _pr = max(0.0, min(_b, _m - _in)); _b = max(0.0, _b - _pr)
    bal3 = _b
    check_close("TCO year3 net = outlays + remaining loan balance - value (paid-off view)", t["y3"]["net"], t["y3"]["outlays"] + bal3 - t["y3"]["value"], 1e-6)
    check_close("TCO year5 net = outlays - value (loan finished by year 4)", t["y5"]["net"], t["y5"]["outlays"] - t["y5"]["value"], 1e-6)
    check_close("TCO total outlays = upfront + 12*3 payments/running... (year1)",
                t["rows"][0]["outlays"], t["upfront"] + 12 * (t["monthlyPay"] + 2100000 / 12 + 1100000 / 12 + t["taxYear1"] / 12 + 600000 / 12), 1e-6)
    check_close("TCO KR tax year1 from cc", t["taxYear1"], 519480.0, 1e-9)
    check_close("TCO year3 tax total = 519480 + 520000? (year3 reduced 5%)",
                t["y3"]["tax"], 519480 + 519480 + round(519480 * 0.95 / 10) * 10, 1e-6)
    tcash = py_tco({"finance": "cash"}, {}, "ko")
    check_close("TCO cash: upfront = price + tax + fees, no monthly", tcash["upfront"], 35000000 * 1.07 + 450000, 1e-9)
    check_close("TCO cash monthlyPay = 0", tcash["monthlyPay"], 0.0, 1e-9)
    t0 = py_tco({"apr": 0, "d1": 0, "d2": 0, "maintGrowth": 0, "fuel": 0, "insurance": 0, "maint": 0, "autoTaxAuto": False, "autotax": 0}, {"taxRate": 0, "fees": 0}, "ko")
    check_close("TCO zero depreciation, zero tax/fees, zero running, 0% APR: year5 net = 0", t0["y5"]["net"], 0.0, 1e-6)
    check_close("TCO cash: year1 net never negative (depreciation + tax + running)", py_tco({"finance": "cash"}, {}, "ko")["rows"][0]["net"] > 0, True)
    check_close("TCO maintenance growth: year3 maint = 600000*1.08^2 * 3? (per-year split check)",
                t["y5"]["maint"], 600000 * (1 + 1.08 + 1.08 ** 2 + 1.08 ** 3 + 1.08 ** 4), 1e-6)
    # buyout breakeven
    b = t["buyout"]
    check_close("Buyout breakeven = contract residual - return cost", b["breakeven"],
                35000000 * 0.45 - (0 + 0), 1e-9)
    check_eq("Buyout verdict: market 25.0M > 15.75M -> buyout", b["verdict"], "buyout")
    b2 = py_tco({"d1": 40, "d2": 25}, {"residualPct": 45}, "ko")["buyout"]
    check_eq("Buyout verdict: low market value -> return", b2["verdict"], "return")
    b3 = py_tco({"d1": 18, "d2": 11, "returnExtra": 500000}, {"residualPct": 45, "term": 36, "dispFee": 395}, "en")["buyout"]
    check_close("Buyout breakeven (EN, 36m, extra 500k) = res - extra - dispFee",
                b3["breakeven"], 35000000 * 0.45 - 500000 - 395, 1e-9)
    check_close("Buyout market value at 36m uses (1-d2)^(3-1)", b3["marketAtEnd"],
                35000000 * 0.82 * 0.89 ** 2, 1e-9)
    b4 = py_tco({"d1": 18, "d2": 11}, {"residualPct": 0.82 * 0.89 ** 3 * 100.0}, "ko")["buyout"]
    check_eq("Buyout verdict: contract residual equals market -> even", b4["verdict"], "even")

    # --- Prepayment ---
    p = py_pp({})
    check_close("Prepay fee = extra * feeRate (5M * 0.7%)", p["fee"], 35000.0, 1e-9)
    check_close("Balance after prepay = 20M - 5M", p["B1"], 15000000.0, 1e-9)
    check_close("Prepay shorten: n1 clears B1 at old payment", p["n1"], py_months_to_clear(15000000, 5.5, p["m0"]), 1e-12)
    check_close("Prepay shorten: intAfter = m0*n1 - B1", p["intAfter"], p["m0"] * p["n1"] - 15000000, 1e-9)
    check_close("Prepay net saving = interest saved - fee", p["netSaved"], p["interestSaved"] - p["fee"], 1e-9)
    p_red = py_pp({"mode": "reduce"})
    check_close("Prepay reduce: new payment = PMT(15M, 5.5%, 36)", p_red["m1"], py_pmt(15000000, 5.5, 36), 1e-9)
    check_close("Prepay reduce: term kept", p_red["n1"], 36.0, 1e-12)
    check_close("Prepay reduce: intAfter = m1*n - B1", p_red["intAfter"], p_red["m1"] * 36 - 15000000, 1e-9)
    p_full = py_pp({"extra": 999999999})
    check_eq("Prepay whole balance: n1 = 0", p_full["n1"], 0.0)
    check_eq("Prepay whole balance: intAfter = 0", p_full["intAfter"], 0.0)
    check_close("Prepay whole balance: netSaved = intBefore - fee", p_full["netSaved"], p_full["intBefore"] - p_full["fee"], 1e-9)
    p_zero = py_pp({"extra": 0})
    check_eq("Prepay 0: fee 0 and netSaved 0", (p_zero["fee"], round(p_zero["netSaved"], 6)), (0.0, 0.0))
    p_0r = py_pp({"rate": 0, "newRate": 0})
    check_eq("0% loan: interest 0, refinance breakeven None", (p_0r["intBefore"], p_0r["be"]), (0.0, None))

    # --- Refinance ---
    check_close("Refi monthly saving = m0 - mNew", p["monthlySaving"], p["m0"] - py_pmt(20000000, 4.3, 36), 1e-9)
    check_eq("Refi breakeven = ceil(fee / monthly saving)", p["be"], math.ceil(800000 / p["monthlySaving"]))
    check_close("Refi net = gross saved - fee", p["refiNet"], p["intBefore"] - p["intNew"] - 800000, 1e-9)
    p_same = py_pp({"newRate": 5.5, "newFee": 0})
    check_eq("Refi same rate: breakeven None", p_same["be"], None)
    p_high = py_pp({"newRate": 7.0, "newFee": 0})
    check("Refi higher rate: monthly saving < 0 and breakeven None", p_high["monthlySaving"] < 0 and p_high["be"] is None)
    p_long = py_pp({"newRate": 5.45, "newFee": 2000000})
    check("Refi tiny saving: breakeven beyond remaining term", p_long["be"] is not None and p_long["be"] > 36)

    # --- Early termination ---
    e = p["et"] = {"remainPay": p["remainPay"], "penalty": p["penalty"], "savedByExit": p["savedByExit"]}
    check_close("Early termination: remaining 36 months * 720,000 = 25,920,000", e["remainPay"], 36 * 720000, 1e-9)
    check_close("Early termination penalty = 30% remaining + depreciation", e["penalty"], 36 * 720000 * 0.3, 1e-9)
    check_close("Exit saving = remaining - penalty", e["savedByExit"], 36 * 720000 - e["penalty"], 1e-9)
    p_et2 = py_pp({"etElapsed": 60, "etTerm": 48, "etPenalty": 100, "etDep": 500000})
    check_eq("Elapsed clamped to term: remaining 0", p_et2["remaining"], 0)
    check_close("Penalty with dep comp and 100% rate", p_et2["penalty"], 500000.0, 1e-9)
    check_close("Loan payoff fee on same balance = balance * feeRate", p["loanPayoffFee"], 20000000 * 0.007, 1e-9)

    # ------------------------------------------------------------------
    # 2. Default-scenario expectations (visible on the live page)
    # ------------------------------------------------------------------
    d_kr = py_lv({}, "ko")
    o = d_kr["options"]
    print("== Default KR loan vs lease ==")
    for k in ["cash", "loan", "leaseReturn", "leaseBuyout", "rent"]:
        print("  %-12s upfront=%12.0f monthly=%10.0f total=%13.0f oc=%11.0f asset=%11.0f net=%13.0f" % (
            k, o[k]["upfront"], o[k]["monthlyPay"], o[k]["total"], o[k]["oc"], o[k]["asset"], o[k]["net"]))
    print("  lease: cap=%.0f dep=%.2f finFee=%.2f monthly=%.2f mf=%.6f" % (
        d_kr["lease"]["capCost"], d_kr["lease"]["dep"], d_kr["lease"]["finFee"], d_kr["lease"]["monthly"], d_kr["lease"]["mf"]))
    print("  loan: financed=%.0f interest=%.2f" % (d_kr["financed"], d_kr["loanInterest"]))
    print("  best=%s diff=%.2f" % (d_kr["best"], d_kr["diff"]))

    d_usd = py_lv({}, "en")
    print("== Default USD (EN) loan vs lease ==")
    for k in ["cash", "loan", "leaseReturn", "leaseBuyout", "rent"]:
        print("  %-12s net=%11.2f total=%11.2f oc=%10.2f" % (k, d_usd["options"][k]["net"], d_usd["options"][k]["total"], d_usd["options"][k]["oc"]))
    print("  lease monthly=%.2f best=%s" % (d_usd["lease"]["monthly"], d_usd["best"]))

    dt = py_tco({}, {}, "ko")
    print("== Default KR TCO ==")
    print("  y3 net=%.0f outlays=%.0f value=%.0f" % (dt["y3"]["net"], dt["y3"]["outlays"], dt["y3"]["value"]))
    print("  y5 net=%.0f outlays=%.0f value=%.0f running5=%.0f" % (dt["y5"]["net"], dt["y5"]["outlays"], dt["y5"]["value"], dt["running5"]))
    print("  buyout: contract=%.0f market=%.0f return=%.0f breakeven=%.0f diff=%.0f verdict=%s" % (
        dt["buyout"]["contractResidual"], dt["buyout"]["marketAtEnd"], dt["buyout"]["returnCost"],
        dt["buyout"]["breakeven"], dt["buyout"]["diff"], dt["buyout"]["verdict"]))

    dpp = py_pp({})
    print("== Default prepayment ==")
    print("  fee=%.2f intBefore=%.2f n1=%.3f m1=%.2f intAfter=%.2f saved=%.2f net=%.2f" % (
        dpp["fee"], dpp["intBefore"], dpp["n1"], dpp["m1"], dpp["intAfter"], dpp["interestSaved"], dpp["netSaved"]))
    print("  mNew=%.2f intNew=%.2f monthlySaving=%.2f refiNet=%.2f be=%s" % (
        dpp["mNew"], dpp["intNew"], dpp["monthlySaving"], dpp["refiNet"], dpp["be"]))
    print("  et: remainPay=%.0f penalty=%.0f savedByExit=%.0f loanPayoffFee=%.0f" % (
        dpp["remainPay"], dpp["penalty"], dpp["savedByExit"], dpp["loanPayoffFee"]))

    # --- explicit default-value checks ---
    check_close("Default KR: cash net matches model", o["cash"]["net"], o["cash"]["total"] + o["cash"]["oc"] - o["cash"]["asset"], 1e-9)
    check_close("Default KR: lease buyout net equals return net (residual paid = car value)", o["leaseBuyout"]["net"], o["leaseReturn"]["net"], 1e-9)
    check("Default KR: winner is one of the four ranked options (cash/loan/leaseReturn/rent)", d_kr["best"] in ("cash", "loan", "leaseReturn", "rent"))

    # --- Live comparison cases ---
    add_lv("KR default", {}, "ko")
    add_lv("KR compact 4% tax, 36m, residual 55%", {"taxRate": 4, "term": 36, "residualPct": 55}, "ko")
    add_lv("KR EV reduction 1.4M, 0% loan APR, 60m", {"taxDiscount": 1400000, "apr": 0, "term": 60, "residualPct": 40}, "ko")
    add_lv("KR lease quoted payment 500,000, return includes", {"leaseMonthly": 500000, "rentIncludes": True}, "ko")
    add_lv("KR rent excludes insurance/tax, deposit 0", {"rentIncludes": False, "down": 0, "insurance": 1200000, "autotax": 600000}, "ko")
    add_lv("EN default USD", {}, "en")
    add_lv("EN 3-year lease with acq/disp fees, 60m loan 24m?", {"term": 36, "residualPct": 60, "taxRate": 8.25, "dispFee": 395, "acqFee": 695}, "en")
    add_lv("Zero return rate & full down payment", {"returnRate": 0, "down": 40000000}, "ko")

    add_tco("KR default TCO", {}, {}, "ko")
    add_tco("KR cash purchase, EV curve 22/15", {"finance": "cash", "d1": 22, "d2": 15, "cc": 0, "autoTaxAuto": False, "autotax": 130000}, {}, "ko")
    add_tco("KR 60m loan 9.5%, maint growth 0", {"apr": 9.5, "term": 60, "maintGrowth": 0, "d1": 20, "d2": 13}, {}, "ko")
    add_tco("KR auto tax from cc 1600, 36m term in tab1", {"cc": 1600, "autoTaxAuto": True, "returnExtra": 500000}, {"term": 36, "residualPct": 55}, "ko")
    add_tco("EN default TCO, EN tab1 lease", {}, {}, "en")
    add_tco("EN cash, zero depreciation & running", {"finance": "cash", "d1": 0, "d2": 0, "fuel": 0, "insurance": 0, "maint": 0, "autotax": 0}, {"taxRate": 0, "fees": 0}, "en")

    add_pp("Default prepayment (shorten)", {})
    add_pp("Reduce payment mode", {"mode": "reduce"})
    add_pp("Pay off entire balance", {"extra": 999999999})
    add_pp("Zero extra", {"extra": 0})
    add_pp("0% rate & 0% new rate", {"rate": 0, "newRate": 0})
    add_pp("Refinance same rate", {"newRate": 5.5, "newFee": 0})
    add_pp("Refinance tiny saving beyond term", {"newRate": 5.45, "newFee": 2000000, "remain": 36})
    add_pp("Early exit 100% penalty with depreciation comp", {"etPenalty": 100, "etDep": 500000, "etElapsed": 24, "etTerm": 48})
    add_pp("Elapsed beyond term clamped", {"etElapsed": 60, "etTerm": 48, "etRemain": 0})

    # cross-check LIVE_CASES counts
    check("Live comparison cases generated (23 cases)", len(LIVE_CASES) == 23, "count=%d" % len(LIVE_CASES))

    os.makedirs(EVIDENCE, exist_ok=True)
    passed = sum(1 for r in RESULTS if r["pass"])
    with open(os.path.join(EVIDENCE, "verification-results.json"), "w") as fp:
        json.dump({"total": len(RESULTS), "passed": passed, "failed": len(FAILS), "results": RESULTS}, fp, ensure_ascii=False, indent=1)
    with open(os.path.join(EVIDENCE, "live-compare-inputs.json"), "w") as fp:
        json.dump({"cases": LIVE_CASES}, fp, ensure_ascii=False)
    print("\nPYTHON CHECKS: %d/%d passed" % (passed, len(RESULTS)))
    if FAILS:
        print("FAILURES:")
        for nm, dt in FAILS:
            print("  -", nm, "|", dt)
    return len(FAILS) == 0


if __name__ == "__main__":
    ok = run()
    raise SystemExit(0 if ok else 1)
