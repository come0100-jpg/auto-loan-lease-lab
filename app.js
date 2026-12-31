/* =====================================================================
 * Auto Loan vs. Lease & TCO Lab — app.js
 *   #loan-vs-lease  Cash vs. loan vs. lease vs. long-term rental (+ opportunity cost)
 *   #tco            3 / 5-year total cost of ownership, depreciation curve, buyout vs. return breakeven
 *   #prepayment     Early payoff, refinance breakeven, lease / rental early-termination penalty
 *   #report         Scenario summary, saved scenarios, share link, CSV, 1-page print
 * Static, no server. Everything runs in the browser; inputs stay in localStorage.
 * ===================================================================== */
(function () {
  'use strict';

  /* =====================================================================
   * 1. Constants
   * ===================================================================== */

  var TAB_IDS = ['loan-vs-lease', 'tco', 'prepayment', 'report'];
  var DEFAULT_LANG = 'en';
  var STORE_LANG = 'all-lang';
  var STORE_THEME = 'all-theme';
  var STORE_CUR = 'all-cur';
  var STORE_LV = 'all-lv';
  var STORE_TCO = 'all-tco';
  var STORE_PP = 'all-pp';
  var STORE_SC = 'all-scenarios';
  var AFFILIATE_TRACKING_ID = 'utility-auto-loan-gear';
  var PAGE_URL = 'https://come0100-jpg.github.io/auto-loan-lease-lab/';
  var MAX_SCENARIOS = 8;
  var TERMS = [24, 36, 48, 60];
  var TCO_YEARS = 5;

  function DEFAULTS_KRW() {
    return {
      lv: { price: 35000000, term: 48, residualPct: 45, down: 3500000, apr: 5.5, leaseApr: 6.5, leaseMonthly: 0, rentMonthly: 720000, rentIncludes: true, taxRate: 7, taxDiscount: 0, fees: 450000, acqFee: 0, dispFee: 0, insurance: 1100000, maint: 600000, autotax: 520000, returnRate: 4 },
      tco: { price: 35000000, down: 3500000, finance: 'loan', apr: 5.5, term: 48, d1: 18, d2: 11, fuel: 2100000, insurance: 1100000, cc: 1998, autoTaxAuto: true, autotax: 519480, maint: 600000, maintGrowth: 8, returnExtra: 0 },
      pp: { balance: 20000000, rate: 5.5, remain: 36, feeRate: 0.7, extra: 5000000, mode: 'shorten', newRate: 4.3, newFee: 800000, etType: 'lease', etMonthly: 720000, etElapsed: 12, etTerm: 48, etPenalty: 30, etDep: 0 }
    };
  }
  function DEFAULTS_USD() {
    return {
      lv: { price: 35000, term: 48, residualPct: 45, down: 3500, apr: 6.5, leaseApr: 7, leaseMonthly: 0, rentMonthly: 650, rentIncludes: true, taxRate: 7, taxDiscount: 0, fees: 400, acqFee: 695, dispFee: 395, insurance: 1600, maint: 700, autotax: 300, returnRate: 5 },
      tco: { price: 35000, down: 3500, finance: 'loan', apr: 6.5, term: 48, d1: 18, d2: 11, fuel: 1500, insurance: 1600, cc: 2000, autoTaxAuto: false, autotax: 300, maint: 700, maintGrowth: 8, returnExtra: 0 },
      pp: { balance: 20000, rate: 6.5, remain: 36, feeRate: 0.5, extra: 5000, mode: 'shorten', newRate: 4.9, newFee: 500, etType: 'lease', etMonthly: 650, etElapsed: 12, etTerm: 48, etPenalty: 30, etDep: 0 }
    };
  }
  function defaultsFor(cur) { return cur === 'USD' ? DEFAULTS_USD() : DEFAULTS_KRW(); }

  /* =====================================================================
   * 2. Strings (EN / KR)
   * ===================================================================== */

  var STR = {
    skipLink: ['Skip to content', '본문으로 건너뛰기'],
    brand: ['Auto Loan & Lease Lab', '자동차 할부·리스 랩'],
    brandTag: ['Cash · Loan · Lease · TCO', '현금·할부·리스·TCO'],
    themeDark: ['Dark', '다크'],
    themeLight: ['Light', '라이트'],
    curKRW: ['₩ KRW', '₩ 원'],
    curUSD: ['$ USD', '$ 달러'],
    heroKicker: ['Cash · Loan · Lease · Long-term rental · Total cost of ownership', '현금 · 할부 · 리스 · 장기렌트 · 총소유비용'],
    heroTitle: ['What does the car really cost? Compare cash, loan, lease and long-term rental all the way to the end of the term.', '차, 정말 얼마가 들까요? 현금·할부·리스·장기렌트를 만기까지 총비용으로 비교하세요.'],
    heroSub: ['Enter the vehicle price, rates, residual value, taxes and running costs. See the monthly payment, upfront cost, total spend at buyout or return, and the opportunity cost of paying cash — then simulate 3- and 5-year total cost of ownership, the buyout vs. return breakeven, early payoff, refinancing and early-termination penalties. Save scenarios, compare them, and print a one-page report.', '차량 가격, 금리, 잔존가치, 세금, 유지비를 입력하세요. 월 납입금·초기 납입금·만기 인수/반납 총지출과 현금 구입의 기회비용까지 한눈에 비교하고, 3·5년 총소유비용(TCO), 인수 vs 반납 손익분기, 중도상환·대환·조기 해지 위약금까지 계산해 보세요. 시나리오를 저장해 비교하고 1페이지 리포트로 인쇄할 수 있습니다.'],
    heroChip1: ['Cash vs. loan vs. lease vs. rental · opportunity cost', '현금·할부·리스·장기렌트 · 기회비용'],
    heroChip2: ['3 / 5-year TCO · depreciation curve · buyout breakeven', '3·5년 TCO · 감가상각 곡선 · 인수/반납 손익분기'],
    heroChip3: ['Early payoff · refinance breakeven · early-termination penalty', '중도상환 · 대환 손익분기 · 조기 해지 위약금'],
    heroChip4: ['Scenario comparison · 1-page PDF', '시나리오 비교 · 1페이지 PDF'],
    heroNotice: ['For comparison and planning only. Actual quotes, tax rates, fees, residual values and penalties differ by lender, lessor, region and date. Nothing here is a quote, a guarantee, or financial, tax or legal advice.', '비교·계획 참고용입니다. 실제 견적·세율·수수료·잔존가치·위약금은 금융사·리스사·지역·시점에 따라 다릅니다. 이 화면의 수치는 견적이나 보장이 아니며 금융·세무·법률 자문이 아닙니다.'],

    tabLoan: ['Loan vs. lease', '할부 vs 리스'],
    tabLoanSub: ['Cash · loan · lease · rental', '현금·할부·리스·장기렌트'],
    tabTco: ['3–5 yr TCO', '3·5년 TCO'],
    tabTcoSub: ['Depreciation · running cost · buyout', '감가상각 · 유지비 · 인수/반납'],
    tabPrep: ['Payoff & refinance', '중도상환·대환'],
    tabPrepSub: ['Prepay · refinance · early exit', '중도상환 · 대환 · 조기해지'],
    tabReport: ['Report & compare', '리포트·비교'],
    tabReportSub: ['Scenarios · share · CSV · PDF', '시나리오 · 공유 · CSV · PDF'],

    /* ---- Common ---- */
    curLineLabel: ['Currency', '통화'],
    curLineNote: ['— display unit only; no exchange-rate conversion.', '— 표시 단위일 뿐, 환율 환산은 하지 않습니다.'],
    resultBadge: ['RESULT', '결과'],
    exampleBtn: ['Load example', '예시 불러오기'],
    saveScenarioBtn: ['＋ Save as scenario', '＋ 시나리오로 저장'],
    saveScenarioBtn2: ['Save current calculations', '현재 계산 저장'],
    copyResultBtn: ['Copy result', '결과 복사'],
    copyResultToast: ['Copied to clipboard.', '클립보드에 복사했습니다.'],
    copyFailMsg: ['Copy failed — select and copy manually.', '복사에 실패했습니다. 직접 선택해 복사해 주세요.'],
    exampleToast: ['Example values loaded.', '예시 값을 불러왔습니다.'],
    curToast: ['Switched to {cur} and loaded the example values for that currency.', '{cur} 통화로 바꾸고 해당 통화 예시 값을 불러왔습니다.'],
    winBadge: ['Lowest', '최저'],
    thYear: ['Year', '연차'],
    tcoNow: ['Now', '현재'],

    /* ---- Tab 1: Loan vs lease ---- */
    lvTitle: ['Cash vs. loan vs. lease vs. long-term rental', '현금 vs 할부 vs 리스 vs 장기렌트'],
    lvLead: ['Enter the vehicle price, term, rates, expected residual value, taxes, fees and running costs. The result compares all four ways to pay on the same basis — upfront cost, monthly payment, total paid to the end of the term, the opportunity cost of the cash you put in (at the return you set), the car\'s value at the end, and the net cost after that value.', '차량 가격, 계약 기간, 금리, 예상 잔존가치, 세금·수수료, 유지비를 입력하세요. 네 가지 방법을 같은 기준으로 비교합니다 — 초기 납입금, 월 납입금, 만기까지 총 지출, 납입한 돈의 기회비용(설정한 연 수익률), 만기 차량가치, 그리고 차량가치를 뺀 순비용입니다.'],
    lvInputTitle: ['Vehicle and finance terms', '차량·금융 조건 입력'],
    lvPriceLabel: ['Vehicle price', '차량 가격'],
    lvTermLabel: ['Contract term (months)', '계약 기간 (개월)'],
    lvResidualLabel: ['Expected residual value (%)', '예상 잔존가치 (%)'],
    lvResidualHint: ['Share of the vehicle price the car is worth at the end of the term — also the lease buyout price. A 3-year Korean mid-size car is typically around 55–65%, 5 years around 40–50%.', '만기 시점 차량 가격 대비 차의 가치 비율이며 리스 만기 인수 가격이기도 합니다. 국산 중형차는 보통 3년 55~65%, 5년 40~50% 수준입니다.'],
    lvDownLabel: ['Down payment / deposit', '선수금 / 보증금'],
    lvDownHint: ['Loan: reduces the amount borrowed. Lease: reduces the cap cost (선수금). Long-term rental: refundable deposit returned at the end.', '할부: 대출 원금을 줄입니다. 리스: 총리스료(선수금)를 줄입니다. 장기렌트: 만기에 돌려받는 보증금입니다.'],
    lvAprLabel: ['Loan APR (%)', '할부 금리 APR (%)'],
    lvLeaseAprLabel: ['Lease APR (%)', '리스 금리 APR (%)'],
    lvMfLabel: ['Money factor (APR ÷ 2400)', '머니팩터 (APR ÷ 2400)'],
    lvMfHint: ['US leases quote a money factor. Editing it sets the lease APR = money factor × 2400; editing the APR updates the money factor.', '미국식 리스는 머니팩터로 금리를 표시합니다. 머니팩터를 고치면 리스 APR = 머니팩터 × 2400으로 바뀌고, APR을 고치면 머니팩터가 함께 바뀝니다.'],
    lvLeaseMonthlyLabel: ['Quoted lease payment (monthly)', '월 리스료 (견적 직접 입력)'],
    lvLeaseMonthlyHint: ['Leave 0 to calculate the lease payment from depreciation + finance fee. Enter a dealer quote to use it instead.', '0이면 감가상각 + 금융수수료로 월 리스료를 계산합니다. 딜러 견적이 있으면 그 금액을 입력해 사용하세요.'],
    lvRentLabel: ['Long-term rental payment (monthly)', '월 장기렌트료'],
    lvRentIncLabel: ['Long-term rental payment includes insurance and annual vehicle tax', '장기렌트료에 보험료·자동차세 포함'],
    lvTaxHead: ['Taxes, fees and running costs', '세금·수수료·유지비'],
    lvTaxRateLabel: ['Acquisition tax / sales tax (%)', '취등록세율 (%)'],
    lvTaxRateHintKo: ['Korean passenger car acquisition tax is usually 7% (acquisition tax + local education tax). Compact cars 4%; EVs get a reduction up to the cap.', '한국 승용차 취득세율은 보통 7%(취득세 + 지방교육세)입니다. 경차 4%, 전기차는 감면 한도 내에서 줄어듭니다.'],
    lvTaxRateHintEn: ['US sales tax varies by state and county. On a lease, sales tax is applied to each monthly payment.', '미국 판매세는 주·카운티마다 다릅니다. 리스는 매월 납입료에 판매세가 붙습니다.'],
    lvTaxDiscountLabel: ['Acquisition tax reduction', '취득세 감면액'],
    lvTaxDiscountHint: ['E.g. an EV reduction (capped at 1,400,000 KRW per vehicle). Check the current rules at purchase.', '예: 전기차 감면(차량당 최대 140만 원). 감면 한도·기간은 구매 시점 기준으로 확인하세요.'],
    lvPresetLabel: ['Quick tax presets (Korea)', '빠른 세율 프리셋 (한국)'],
    lvPresetStd: ['Passenger car 7%', '일반 승용 7%'],
    lvPresetCompact: ['Compact car 4%', '경차 4%'],
    lvPresetEv: ['EV — 7% with 1,400,000 reduction', '전기차 — 7%, 감면 140만 원'],
    lvFeesLabel: ['Registration & doc fees', '공채·등록 부대비용'],
    lvFeesHint: ['KR: bond purchase and registration agency costs (excluding acquisition tax). US: title, registration and doc fees.', '한국: 공채 매입비·등록 대행 수수료 등(취득세 제외). 미국: 명의이전·등록·문서 수수료.'],
    lvAutoTaxLabel: ['Annual vehicle tax', '연 자동차세'],
    lvAutoTaxHint: ['KR: about 520,000 KRW a year for a 2,000cc passenger car (200 KRW/cc + 30% local education tax). Tab 2 can calculate it from displacement.', '한국: 2,000cc 승용차 기준 연 약 52만 원(200원/cc + 지방교육세 30%). 2번 탭에서 배기량으로 계산할 수 있습니다.'],
    lvAcqFeeLabel: ['Acquisition fee (lease)', '취득 수수료 (리스)'],
    lvDispFeeLabel: ['Disposition fee (lease return)', '반납 수수료 (리스)'],
    lvInsuranceLabel: ['Insurance (per year)', '연 보험료'],
    lvMaintLabel: ['Maintenance & wear (per year)', '연 정비비 (소모품)'],
    lvReturnLabel: ['Opportunity return of cash (% a year)', '기회비용 연 수익률 (%)'],
    lvReturnHint: ['What the money you pay (now or monthly) could have earned if kept invested. Each payment\'s forgone compound growth is added to the cost — the higher this is, the friendlier financing and leasing look.', '지금 또는 매월 내는 돈을 투자했다면 벌 수 있었던 수익률입니다. 납입 시점마다 포기한 복리 수익을 비용에 더합니다 — 이 값이 높을수록 할부·리스가 유리해 보입니다.'],
    lvResultTitle: ['Lowest net cost option', '최저 순비용 방법'],
    lvOutLabel: ['Lowest net cost — opportunity cost included', '기회비용 포함 최저 순비용'],
    optCash: ['Cash', '현금'],
    optLoan: ['Loan (installment)', '할부'],
    optLeaseReturn: ['Lease — return', '리스 (반납)'],
    optLeaseBuyout: ['Lease — buyout', '리스 (인수)'],
    optRent: ['Long-term rental', '장기렌트'],
    lvCellNetLabel: ['Net cost (TCO)', '순비용 (TCO)'],
    lvHlCash: ['Cash purchase — total outlay', '현금 구입 총지출'],
    lvHlLoanMonthly: ['Loan — monthly payment', '할부 월 납입금'],
    lvHlLoanInterest: ['Loan — total interest', '할부 총 이자'],
    lvHlLeaseMonthly: ['Lease — monthly payment', '리스 월 납입료'],
    lvHlLeaseReturn: ['Lease — total outlay if returned', '리스 만기 반납 총지출'],
    lvHlLeaseBuyout: ['Lease — total outlay if bought out', '리스 만기 인수 총지출'],
    lvHlRent: ['Long-term rental — total outlay', '장기렌트 만기 총지출'],
    lvHlBest: ['Lowest net cost (opportunity cost included)', '기회비용 반영 최저 순비용'],
    lvTableTitle: ['Detailed comparison — upfront, monthly, total paid, opportunity cost, car value and net cost', '상세 비교 — 초기 납입·월 납입·총 납입·기회비용·차량가치·순비용'],
    lvThOption: ['Option', '방법'],
    lvThUpfront: ['Upfront', '초기 납입'],
    lvThMonthly: ['Monthly', '월 납입'],
    lvThTotal: ['Total paid', '총 납입'],
    lvThOpp: ['Opportunity cost', '기회비용'],
    lvThValue: ['Car value at end', '만기 차량가치'],
    lvThNet: ['Net cost', '순비용'],
    lvOutStatusTpl: ['{name} · saves {diff} vs. next best', '{name} · 2위보다 {diff} 절약'],
    lvTieStatus: ['All options are within 1% of each other.', '모든 방법이 1% 이내로 비슷합니다.'],
    lvSubCashTpl: ['Paid upfront · car value at end {v}', '전액 선납 · 만기 차량가치 {v}'],
    lvSubLoanTpl: ['Monthly {m} · interest {i}', '월 {m} · 이자 {i}'],
    lvSubLeaseRetTpl: ['Monthly {m} · return fee {f}', '월 {m} · 반납 수수료 {f}'],
    lvSubLeaseBuyTpl: ['Monthly {m} + residual {r}', '월 {m} + 잔존가치 {r}'],
    lvSubRentTpl: ['Monthly {m} · deposit refunded', '월 {m} · 보증금 환급'],
    lvHlSubTpl: ['Lease payment = depreciation {d} + finance fee {f} (money factor {mf}, APR {apr}%). Residual value {res} · return fee {disp} · rental deposit {dep} refunded at the end.', '리스 월 납입료 = 감가상각 {d} + 금융수수료 {f} (머니팩터 {mf}, APR {apr}%). 잔존가치 {res} · 반납 수수료 {disp} · 렌트 보증금 {dep}은 만기에 환급됩니다.'],
    lvHlQuotedSub: ['A quoted lease payment is used instead of the calculated one.', '월 리스료는 계산값 대신 입력한 견적 금액을 사용했습니다.'],
    lvResNote: ['How it is compared: loan = equal monthly installments on (price − down payment + acquisition tax/sales tax + fees). Lease = (cap cost − residual) ÷ term + (cap cost + residual) × money factor, or the quoted payment you enter; in US mode sales tax is added to each lease payment, while in Korean mode acquisition tax and registration are assumed to be included in the lease payment. Long-term rental = the monthly rent you enter, with the deposit returned at the end. Every option also pays insurance, vehicle tax (unless included in the rent) and maintenance each month. The car you own at the end is credited at the expected residual value. Opportunity cost = each payment × ((1 + return)^(months left ÷ 12) − 1).', '비교 방식: 할부 = (차량가 − 선수금 + 취득세 + 부대비용)을 원리금균등으로 상환. 리스 = (총리스료 − 잔존가치) ÷ 기간 + (총리스료 + 잔존가치) × 머니팩터, 또는 입력한 견적 월 리스료. 미국 모드에서는 매월 리스료에 판매세를 더하고, 한국 모드에서는 취득세·등록비가 리스료에 포함된 것으로 봅니다. 장기렌트 = 입력한 월 렌트료(보증금은 만기 환급). 모든 방법에 매월 보험료·자동차세(렌트 포함 시 제외)·정비비가 더해집니다. 만기에 소유하게 되는 차는 예상 잔존가치로 인정합니다. 기회비용 = 각 납입액 × ((1 + 수익률)^(남은 개월 ÷ 12) − 1).'],
    lvChartTitle: ['Cumulative cost by month — cash, loan, lease (return) and rental', '월별 누적 비용 — 현금·할부·리스(반납)·장기렌트'],
    lvChartSub: ['Running costs included (insurance, vehicle tax, maintenance). The car\'s value at the end is not subtracted here — see the net cost cells above.', '유지비(보험료·자동차세·정비비)를 포함한 누적 지출입니다. 만기 차량가치는 여기서 빼지 않았으니 위의 순비용 칸을 확인하세요.'],
    lvLegendCash: ['Cash', '현금'],
    lvLegendLoan: ['Loan', '할부'],
    lvLegendLease: ['Lease (return)', '리스 (반납)'],
    lvLegendRent: ['Long-term rental', '장기렌트'],

    /* ---- Tab 2: TCO ---- */
    tcoTitle: ['3-year / 5-year total cost of ownership & depreciation simulator', '3년 / 5년 총소유비용 & 감가상각 시뮬레이터'],
    tcoLead: ['Ownership cost is more than the sticker price. Enter the depreciation curve, fuel or charging cost, insurance, vehicle tax and maintenance to see cumulative outlays, the car\'s remaining value and the net cost of ownership year by year — and whether buying out your lease at the end beats returning it.', '자동차 비용은 차량 가격만이 아닙니다. 감가상각 곡선, 유류비·충전비, 보험료, 자동차세, 정비비를 입력해 연도별 누적 지출과 차량 잔존가치, 순소유비용을 확인하고, 리스 만기에 인수하는 것과 반납하는 것 중 어느 쪽이 유리한지 손익분기 가격으로 계산해 보세요.'],
    tcoInputTitle: ['Ownership assumptions', '소유 비용 가정 입력'],
    tcoPriceLabel: ['Vehicle price', '차량 가격'],
    tcoDownLabel: ['Down payment', '선수금'],
    tcoFinanceLabel: ['How you buy it', '구입 방식'],
    tcoFinCash: ['Cash', '현금'],
    tcoFinLoan: ['Loan', '할부'],
    tcoAprLabel: ['Loan APR (%)', '할부 금리 APR (%)'],
    tcoTermLabel: ['Loan term (months)', '할부 기간 (개월)'],
    tcoTaxNote: ['Acquisition tax / sales tax and registration fees are taken from tab 1 and applied to this tab\'s vehicle price.', '취득세·판매세와 등록 부대비용은 1번 탭의 세율·금액을 이 탭의 차량 가격에 적용합니다.'],
    tcoDepHead: ['Depreciation curve', '감가상각 곡선'],
    tcoPresetLabel: ['Quick presets (first year / each following year)', '빠른 프리셋 (1년차 / 이후 매년)'],
    tcoPresetMid: ['Mid-size 18% / 11%', '국산 중형 18% / 11%'],
    tcoPresetLarge: ['Large 20% / 13%', '국산 대형 20% / 13%'],
    tcoPresetEv: ['EV 22% / 15%', '전기차 22% / 15%'],
    tcoPresetImport: ['Import 15% / 12%', '수입차 15% / 12%'],
    tcoD1Label: ['First-year depreciation (%)', '1년차 감가상각률 (%)'],
    tcoD2Label: ['Each following year (%)', '이후 매년 감가상각률 (%)'],
    tcoDepNote: ['Car value after year 1 = price × (1 − first-year rate); after year 2 and later = previous value × (1 − annual rate). Example: 35,000,000 at 18% then 11% → year 3 ≈ 22,740,000 (65%), year 5 ≈ 18,013,000 (51%).', '1년 뒤 차량가치 = 가격 × (1 − 1년차 감가율), 2년차부터는 전년 가치 × (1 − 연 감가율)입니다. 예: 3,500만 원을 18% 후 매년 11%로 보면 3년차 ≈ 2,274만 원(65%), 5년차 ≈ 1,801만 원(51%)입니다.'],
    tcoRunHead: ['Running costs per year', '연간 유지비'],
    tcoFuelLabel: ['Fuel / charging cost (per year)', '연 유류비 / 충전비'],
    tcoFuelHint: ['Not sure? The Fuel, EV & Commute Cost Lab calculates annual fuel or charging cost from distance, efficiency and price.', '모르겠다면? Fuel, EV & Commute Cost Lab에서 주행거리·연비·유가로 연간 유류비·충전비를 계산할 수 있습니다.'],
    tcoFuelBox: ['Fuel or EV charging cost not handy?', '연료비·충전비가 생각나지 않나요?'],
    tcoInsuranceLabel: ['Insurance (per year)', '연 보험료'],
    tcoMaintLabel: ['Maintenance & wear (year 1)', '연 정비비 (1년차)'],
    tcoMaintGrowthLabel: ['Maintenance increase per year (%)', '정비비 연 증가율 (%)'],
    tcoAutoTaxLabel: ['Vehicle tax / annual fees', '연 자동차세 / 세금'],
    tcoCcLabel: ['Engine displacement (cc)', '배기량 (cc)'],
    tcoTaxAutoLabel: ['Calculate Korean vehicle tax from displacement (80/140/200 KRW per cc + 30% local education tax, −5% a year from year 3 up to −50%)', '배기량으로 자동차세 자동 계산 (80/140/200원/cc + 지방교육세 30%, 3년차부터 매년 5%씩 최대 50% 경감)'],
    tcoAutoTaxLabelKo: ['Annual vehicle tax (year 1)', '연 자동차세 (1년차)'],
    tcoReturnExtraLabel: ['Extra return cost at lease end', '리스 반납 시 예상 추가비용'],
    tcoReturnExtraHint: ['Expected excess mileage, wear and damage charges when you return a lease (the disposition fee from tab 1 is added automatically). Used for the buyout vs. return breakeven.', '리스 반납 시 예상되는 초과주행·손상 보상금입니다(1번 탭의 반납 수수료는 자동으로 더해집니다). 인수 vs 반납 손익분기에 사용합니다.'],
    tcoResultTitle: ['5-year net cost of ownership', '5년 순소유비용'],
    tcoOutLabel: ['Net cost of ownership after 5 years (depreciation + tax & fees + interest + running)', '5년 후 순소유비용 (감가상각 + 세금·이자 + 유지비)'],
    tcoMetric3: ['3-year net TCO', '3년 순 TCO'],
    tcoMetric5: ['5-year net TCO', '5년 순 TCO'],
    tcoMetricDep: ['5-year depreciation', '5년 감가상각액'],
    tcoMetricRun: ['5-year running cost', '5년 유지비 합계'],
    tcoThHorizon: ['Horizon', '기간'],
    tcoThTotal: ['Cumulative outlays', '누적 지출'],
    tcoThValue: ['Car value', '차량가치'],
    tcoThNet: ['Net TCO', '순 TCO'],
    tcoThMonthly: ['Monthly equivalent', '월 환산'],
    tcoRow3: ['3 years', '3년'],
    tcoRow5: ['5 years', '5년'],
    tcoBuyoutTitle: ['Buyout vs. return — breakeven price', '인수 vs 반납 — 손익분기 가격'],
    tcoBoContract: ['Contract residual (buyout price)', '계약 잔존가치 (인수 가격)'],
    tcoBoMarket: ['Expected market value at term end', '만기 예상 시장가 (감가곡선)'],
    tcoBoReturnCost: ['Return cost (disposition + extra)', '반납 비용 (수수료 + 추가비용)'],
    tcoBoBreakeven: ['Breakeven market price', '손익분기 시장가'],
    tcoBoVerdict: ['Verdict', '판정'],
    tcoBoNote: ['Buying out costs the contract residual (plus a buyout fee if any); returning costs the disposition fee and expected wear/mileage charges, after which you would need to buy a similar car at market price to be in the same position. Breakeven market price = contract residual − return costs. If the expected market value is above that, buying out is cheaper.', '인수하면 계약 잔존가치를 내고 차를 갖게 됩니다. 반납하면 반납 수수료와 예상 손상·초과주행 비용을 내고 같은 차를 사려면 시장가를 다시 내야 합니다. 손익분기 시장가 = 계약 잔존가치 − 반납 비용입니다. 만기 예상 시장가가 이보다 높으면 인수가 더 유리합니다.'],
    tcoResNote: ['Model: outlays = what you pay for the car (cash at purchase, or down payment plus monthly installments for the loan term) + acquisition tax/sales tax + registration fees + fuel or charging + insurance + vehicle tax + maintenance. Maintenance grows by the annual rate you set. Net TCO for a year = (price − car value) + acquisition tax & fees + interest paid + running costs — the same as cumulative outlays + the loan balance still owed − car value, so it does not depend on how much of the loan is paid off yet. Depreciation is your own assumption, not a forecast of resale value.', '계산 모델: 누적 지출 = 차값(현금은 구입 시 전액, 할부는 선수금 + 할부 기간 월 납입금) + 취득세·판매세 + 등록 부대비용 + 유류비·충전비 + 보험료 + 자동차세 + 정비비. 정비비는 입력한 비율로 매년 오릅니다. 그 해의 순 TCO = (차량가 − 차량가치) + 취득세·부대비용 + 지금까지 낸 이자 + 누적 유지비이며, 이는 (누적 지출 + 남은 대출 잔액 − 차량가치)와 같아 대출 상환 진척과 무관합니다. 감가상각은 입력한 가정이며 시세 예측이 아닙니다.'],
    tcoOutStatusTpl: ['3-year net TCO {v} · {m} a month', '3년 순 TCO {v} · 월 {m}'],
    tcoMonthTpl: ['{v} a month', '월 {v}'],
    tcoDepSubTpl: ['value after 5 years {v}', '5년 후 차량가치 {v}'],
    tcoRunSubTpl: ['fuel {f} · insurance {i} · tax {t} · maintenance {m}', '연료 {f} · 보험 {i} · 세금 {t} · 정비 {m}'],
    tcoBoTermTpl: ['Based on tab 1: {term} months · residual {pct}% · {y}-year value from this depreciation curve', '1번 탭 기준: {term}개월 · 잔존가치 {pct}% · 이 감가곡선의 {y}년차 가치'],
    tcoBoBuyTpl: ['Buy out — cheaper by {diff}', '인수 유리 — {diff} 이득'],
    tcoBoReturnTpl: ['Return — cheaper by {diff}', '반납 유리 — {diff} 이득'],
    tcoBoEvenTxt: ['About equal — either is fine', '비슷함 — 어느 쪽이든 괜찮음'],
    tcoChartTitle: ['Cumulative outlays, car value and net TCO by year', '연도별 누적 지출·차량가치·순 TCO'],
    tcoChartSub: ['Teal area: net TCO (depreciation + tax & fees + interest + running) · gold: cumulative outlays · blue dashed: car value.', '청록 영역: 순 TCO(감가상각 + 세금·이자 + 유지비) · 금색: 누적 지출 · 파랑 점선: 차량가치.'],
    tcoLegendNet: ['Net TCO', '순 TCO'],
    tcoLegendOut: ['Cumulative outlays', '누적 지출'],
    tcoLegendValue: ['Car value', '차량가치'],
    tcoTableTitle: ['Year-by-year total cost of ownership', '연도별 총소유비용 상세'],
    tcoThCarValue: ['Car value', '차량가치'],
    tcoThDep: ['Depreciation (cum.)', '감가상각 (누적)'],
    tcoThInterest: ['Interest (cum.)', '이자 (누적)'],
    tcoThFuel: ['Fuel/charging', '유류비/충전비'],
    tcoThIns: ['Insurance', '보험료'],
    tcoThTax: ['Vehicle tax', '자동차세'],
    tcoThMaint: ['Maintenance', '정비비'],
    tcoThOutlays: ['Total outlays', '누적 지출'],

    /* ---- Tab 3: Prepayment & refinance ---- */
    ppTitle: ['Early payoff, refinancing & early-termination simulator', '중도상환·대환·조기 해지 시뮬레이터'],
    ppLead: ['Paying a lump sum now saves interest but costs a prepayment fee — see the net saving and the new payment or term. A lower refinance rate only pays off after the breakeven month. And if you are thinking of ending a lease or long-term rental early, compare the penalty with the remaining payments and with a loan payoff fee.', '지금 목돈을 갚으면 이자가 줄지만 중도상환수수료가 듭니다 — 순절감액과 새 월 납입금·남은 기간을 확인하세요. 대환은 금리가 낮아도 손익분기 개월을 넘겨야 이득이고, 리스·장기렌트 조기 해지는 위약금을 남은 납입액·할부 중도상환수수료와 비교해 보세요.'],
    ppInputTitle: ['Loan, refinance and contract inputs', '대출·대환·계약 조건 입력'],
    ppSubA: ['Early payoff (prepayment)', '중도상환 (조기 상환)'],
    ppBalanceLabel: ['Remaining loan balance', '현재 남은 대출 잔액'],
    ppRateLabel: ['Current APR (%)', '현재 금리 APR (%)'],
    ppRemainLabel: ['Months remaining', '남은 기간 (개월)'],
    ppFeeRateLabel: ['Prepayment fee (%)', '중도상환수수료율 (%)'],
    ppExtraLabel: ['Lump sum to pay now', '추가 상환 금액'],
    ppFeeHint: ['The prepayment fee is applied to the lump sum you repay (fee = lump sum × rate). Korean banks often charge 0.5–0.8% on the amount repaid early for a fixed period.', '중도상환수수료는 추가 상환액에 요율을 곱해 계산합니다(수수료 = 상환액 × 요율). 국내 은행은 보통 상환액의 0.5~0.8% 수준입니다.'],
    ppModeLabel: ['After paying early', '중도상환 후'],
    ppModeShorten: ['Keep payment · shorten term', '월 납입 유지 · 기간 단축'],
    ppModeReduce: ['Keep term · lower payment', '기간 유지 · 월 납입 감소'],
    ppSubB: ['Refinance to a lower rate', '낮은 금리로 대환 (리파이낸싱)'],
    ppNewRateLabel: ['New APR (%)', '새 금리 APR (%)'],
    ppNewFeeLabel: ['Refinance cost', '대환 비용'],
    ppNewFeeHint: ['Setup, mortgage-registration and admin fees for a new loan. The new loan keeps the same remaining months as the current loan.', '새 대출의 취급 수수료·근저당 설정비·인지세 등입니다. 새 대출의 남은 기간은 현재 대출과 같다고 봅니다.'],
    ppSubC: ['Lease / long-term rental early termination', '리스 / 장기렌트 조기 해지'],
    ppEtTypeLabel: ['Contract type', '계약 유형'],
    ppEtLease: ['Lease', '리스'],
    ppEtRent: ['Long-term rental', '장기렌트'],
    ppEtMonthlyLabel: ['Monthly lease / rent payment', '월 리스료 / 렌트료'],
    ppEtDepLabel: ['Depreciation compensation', '감가 보전금'],
    ppEtElapsedLabel: ['Months elapsed', '경과 개월'],
    ppEtTermLabel: ['Total contract months', '총 약정 기간 (개월)'],
    ppEtPenaltyLabel: ['Penalty rate (%)', '위약금률 (%)'],
    ppEtHint: ['Penalty = remaining payments × penalty rate + depreciation compensation. Actual early-termination charges depend on the contract (remaining payments, depreciation loss, return condition). About 20–40% of remaining payments is a common rule of thumb.', '위약금 = 남은 납입액 × 위약금률 + 감가 보전금입니다. 실제 조기 해지 부담은 계약 조건(잔여 납입액, 차량 감가손실, 반납 상태)에 따라 다르며, 남은 납입액의 20~40% 수준이 흔한 기준입니다.'],
    ppResultTitle: ['Net savings from paying early', '중도상환 순절감액'],
    ppOutLabel: ['Net savings after the prepayment fee', '중도상환수수료 차감 후 순절감액'],
    ppMetricFee: ['Prepayment fee', '중도상환수수료'],
    ppMetricSaved: ['Interest saved', '절감 이자'],
    ppMetricNewPay: ['New monthly payment', '새 월 납입금'],
    ppMetricNewTerm: ['Remaining term', '남은 기간'],
    ppHlIntBefore: ['Remaining interest if you do nothing', '그대로 둘 때 남은 이자'],
    ppHlIntAfter: ['Remaining interest after paying early', '중도상환 후 남은 이자'],
    ppHlNewPay: ['Monthly payment after paying early', '중도상환 후 월 납입금'],
    ppHlRefiPay: ['Monthly payment after refinancing', '대환 후 월 납입금'],
    ppLRefiPay: ['New payment after refinancing', '대환 후 새 월 납입금'],
    ppHlRefiSave: ['Monthly saving after refinancing', '대환 후 월 절감액'],
    ppHlRefiNet: ['Refinance net gain (interest saved − cost)', '대환 순이익 (절감 이자 − 비용)'],
    ppHlRefiBe: ['Refinance breakeven', '대환 손익분기'],
    ppHlEtRemain: ['Lease / rental payments left', '리스/렌트 남은 납입액'],
    ppHlEtPenalty: ['Early-termination penalty', '조기 해지 위약금'],
    ppHlEtSave: ['Saved (or extra) by exiting early', '조기 해지로 절감(또는 추가 부담)'],
    ppHlEtCompare: ['Loan payoff fee on the same balance', '같은 잔액의 할부 중도상환수수료'],
    ppHlBest: ['Net benefit of paying early', '중도상환 순효과'],
    ppResNote: ['Model: the loan is an equal-payment (annuity) loan. Remaining interest = monthly payment × months remaining − balance. Paying a lump sum reduces the balance by that amount; the fee is lump sum × fee rate. Keep payment: the same payment clears the smaller balance sooner (months = −ln(1 − balance × i ÷ payment) ÷ ln(1 + i)). Keep term: the payment is recalculated on the smaller balance. Refinancing recalculates the payment on the same balance and remaining months at the new rate; breakeven = refinance cost ÷ monthly saving (rounded up).', '계산 모델: 대출은 원리금균등 상환입니다. 남은 이자 = 월 납입금 × 남은 개월 − 잔액. 추가 상환하면 잔액이 그만큼 줄고, 수수료 = 상환액 × 요율입니다. 월 납입 유지: 같은 납입금으로 줄어든 잔액을 더 빨리 갚습니다(개월 = −ln(1 − 잔액 × i ÷ 납입금) ÷ ln(1 + i)). 기간 유지: 줄어든 잔액으로 월 납입금을 다시 계산합니다. 대환은 같은 잔액·같은 남은 기간에 새 금리로 월 납입금을 다시 계산하며, 손익분기 = 대환 비용 ÷ 월 절감액(올림)입니다.'],
    ppPayLoanBox: ['Also comparing loan repayment methods or savings rates?', '대출 상환 방식이나 적금·예금 금리도 비교해 볼까요?'],
    ppChartTitle: ['Remaining interest by month — keep, pay early, refinance', '월별 남은 이자 — 유지 · 중도상환 · 대환'],
    ppChartSub: ['Cumulative interest still to be paid (the prepayment or refinance cost is added at month 0).', '앞으로 낼 이자의 누적액입니다(중도상환수수료·대환 비용은 0개월에 더함).'],
    ppLegendKeep: ['Keep as is', '그대로 유지'],
    ppLegendPrepay: ['Pay early (fee included)', '중도상환 (수수료 포함)'],
    ppLegendRefi: ['Refinance (cost included)', '대환 (비용 포함)'],
    ppOutStatusTpl: ['Interest saved {s} − fee {f}', '절감 이자 {s} − 수수료 {f}'],
    ppFeeSubTpl: ['{r}% of {a}', '{a}의 {r}%'],
    ppNewPaySubOldTpl: ['from {old} a month', '기존 월 {old}'],
    ppSamePay: ['same payment kept', '월 납입 유지'],
    ppLessPayTpl: ['−{v} a month', '월 {v} 감소'],
    ppNewTermSubTpl: ['from {old} months', '기존 {old}개월'],
    ppSameTerm: ['same term kept', '기간 유지'],
    ppNewTermValTpl: ['{n} months', '{n}개월'],
    ppNewTermZero: ['Paid off now', '즉시 완납'],
    ppSavedSubTpl: ['remaining interest {b} → {a}', '남은 이자 {b} → {a}'],
    ppBeTpl: ['{m} months', '{m}개월'],
    ppBeNone: ['—', '—'],
    ppBeNoneSub: ['New rate is not lower than the current rate.', '새 금리가 현재 금리보다 낮지 않습니다.'],
    ppBeBeyondTpl: ['{m} months (beyond the {n} left)', '{m}개월 (남은 {n}개월 초과)'],
    ppBeBeyondSub: ['Cost is not recovered within the remaining term.', '남은 기간 안에 비용을 회수하지 못합니다.'],
    ppBeSubTpl: ['{m} of {n} months left', '남은 {n}개월 중 {m}개월'],
    ppHlSubTpl: ['Prepay {a} now · balance {b} → {b1} · refinance {r}% → {nr}% for {n} months · early exit after {e} of {t} months ({rem} left)', '지금 {a} 상환 · 잔액 {b} → {b1} · 대환 {r}% → {nr}% (남은 {n}개월) · 조기 해지 {t}개월 중 {e}개월 경과 (남은 {rem}개월)'],

    /* ---- Tab 4: Report ---- */
    rpPrintTitle: ['Auto Loan · Lease · TCO Report', '자동차 할부·리스·TCO 리포트'],
    rpPrintDate: ['Generated', '생성일'],
    rpTitle: ['Summary, scenarios & one-page report', '요약·시나리오·1페이지 리포트'],
    rpLead: ['This page collects the results of all three calculators. Save different assumptions as scenarios to compare them side by side, copy a share link, copy the summary or CSV, or print a one-page PDF report.', '세 계산기의 결과를 한곳에 모았습니다. 서로 다른 가정을 시나리오로 저장해 나란히 비교하고, 공유 링크를 복사하거나 요약·CSV를 복사하고, 1페이지 PDF 리포트로 인쇄할 수 있습니다.'],
    rpSummaryTitle: ['Current scenario summary', '현재 시나리오 요약'],
    rpLvHead: ['Cash vs. loan vs. lease vs. rental', '현금·할부·리스·장기렌트 비교'],
    rpTcoHead: ['3–5 year total cost of ownership', '3·5년 총소유비용 (TCO)'],
    rpPpHead: ['Prepayment · refinance · early termination', '중도상환·대환·조기 해지'],
    rpNote: ['For comparison and planning only. Prices, rates, taxes, fees, residual values and penalties are assumptions you entered — not quotes or guarantees; nothing here is financial, tax or legal advice. All calculations run in your browser and your inputs stay in this device\'s localStorage.', '비교·계획 참고용입니다. 가격·금리·세율·수수료·잔존가치·위약금은 입력한 가정이며 견적이나 보장이 아닙니다. 금융·세무·법률 자문이 아닙니다. 모든 계산은 브라우저 안에서 실행되며 입력값은 이 기기의 localStorage에만 저장됩니다.'],
    rpFireBox: ['Want to see what the money you save by paying less for the car could grow to?', '차에 덜 쓰고 아낀 돈이 얼마나 불어날 수 있을지 궁금한가요?'],
    rpSaveTitle: ['Save this scenario', '이 시나리오 저장'],
    rpNameLabel: ['Scenario name (optional)', '시나리오 이름 (선택)'],
    rpNamePlaceholder: ['e.g. Base case — 35M car, 48 months', '예: 기본 — 3,500만 원, 48개월'],
    rpSaveHint: ['Up to 8 scenarios are kept in this browser (localStorage). Saving again with the same name replaces it.', '이 브라우저(localStorage)에 최대 8개 시나리오를 저장합니다. 같은 이름으로 다시 저장하면 덮어씁니다.'],
    rpEmpty: ['No saved scenarios yet. Set your numbers in the calculators and press “Save current calculations”, or load a quick example below.', '아직 저장한 시나리오가 없습니다. 계산기에서 값을 정한 뒤 “현재 계산 저장”을 누르거나 아래 빠른 예시를 불러오세요.'],
    rpExampleA: ['＋ Example: base case (5.5% loan)', '＋ 예시: 기본 (할부 5.5%)'],
    rpExampleB: ['＋ Example: 0% promo loan', '＋ 예시: 무이자 할부 프로모션'],
    rpExampleC: ['＋ Example: high rate, long term', '＋ 예시: 고금리·장기'],
    rpCompareTitle: ['Saved scenario comparison', '저장 시나리오 비교'],
    rpCompareEmpty: ['Save at least one scenario to see the comparison table.', '시나리오를 하나 이상 저장하면 비교표가 나타납니다.'],
    rpActionsTitle: ['Share, copy and print', '공유·복사·인쇄'],
    rpShareBtn: ['Copy share link', '공유 링크 복사'],
    rpCopyTextBtn: ['Copy summary text', '요약 텍스트 복사'],
    rpCopyCsvBtn: ['Copy CSV (monthly/yearly data)', 'CSV 복사 (연도·월 데이터)'],
    rpPrintBtn: ['Print / Save as PDF (1 page)', '인쇄 / PDF로 저장 (1페이지)'],
    rpShareHint: ['The share link contains your current inputs in the address itself (nothing is uploaded) — anyone who opens it gets the same numbers.', '공유 링크에는 현재 입력값이 주소 안에 담깁니다(업로드 없음). 링크를 받은 사람도 같은 숫자를 보게 됩니다.'],
    rpLBest: ['Lowest net cost option', '최저 순비용 방법'],
    rpLCash: ['Cash — net cost', '현금 — 순비용'],
    rpLLoan: ['Loan — net cost', '할부 — 순비용'],
    rpLLeaseReturn: ['Lease — return net cost', '리스 반납 — 순비용'],
    rpLLeaseBuyout: ['Lease — buyout net cost', '리스 인수 — 순비용'],
    rpLRent: ['Rental — net cost', '장기렌트 — 순비용'],
    rpLLoanMonthly: ['Loan monthly payment', '할부 월 납입금'],
    rpLLoanInterest: ['Loan total interest', '할부 총 이자'],
    rpLLeaseMonthly: ['Lease monthly payment', '리스 월 납입료'],
    rpLResidual: ['Residual value at end', '만기 잔존가치'],
    rpLOppReturn: ['Opportunity return', '기회비용 수익률'],
    rpLTerm: ['Term', '계약 기간'],
    rpLPrice: ['Vehicle price', '차량 가격'],
    rpLTco3: ['3-year net TCO', '3년 순 TCO'],
    rpLTco5: ['5-year net TCO', '5년 순 TCO'],
    rpLValue5: ['Car value after 5 years', '5년 후 차량가치'],
    rpLDep5: ['5-year depreciation', '5년 감가상각액'],
    rpLTcoMode: ['Purchase method', '구입 방식'],
    rpLBoVerdict: ['Buyout vs. return', '인수 vs 반납'],
    rpLPpNet: ['Prepayment net saving', '중도상환 순절감액'],
    rpLPpFee: ['Prepayment fee', '중도상환수수료'],
    rpLPpTerm: ['Remaining term after prepayment', '중도상환 후 남은 기간'],
    rpLRefiPay: ['New payment after refinancing', '대환 후 새 월 납입금'],
    rpLRefiBe: ['Refinance breakeven', '대환 손익분기'],
    rpLRefiNet: ['Refinance net gain', '대환 순이익'],
    rpLEtPenalty: ['Early-termination penalty', '조기 해지 위약금'],
    rpLEtRemain: ['Remaining lease / rental payments', '남은 리스/렌트 납입액'],
    scDefaultNameTpl: ['Scenario {n} · {term} months', '시나리오 {n} · {term}개월'],
    scMetaTpl: ['{date} · {cur} · {term} months · APR {rate}%', '{date} · {cur} · {term}개월 · APR {rate}%'],
    scLoad: ['Load', '불러오기'],
    scDelete: ['Delete', '삭제'],
    scKpiBestTpl: ['Lowest: {v}', '최저: {v}'],
    scKpiTcoTpl: ['5-yr TCO {v}', '5년 TCO {v}'],
    scKpiLoanTpl: ['Loan {v}/mo', '할부 월 {v}'],
    rpThName: ['Scenario', '시나리오'],
    rpThBest: ['Lowest option', '최저 방법'],
    rpThLowest: ['Lowest net cost', '최저 순비용'],
    rpThTco5: ['5-year TCO', '5년 TCO'],
    rpThLoanPay: ['Loan / month', '할부 월 납입'],
    rpThRefiBe: ['Refinance breakeven', '대환 손익분기'],
    savedToast: ['Scenario saved.', '시나리오를 저장했습니다.'],
    replacedToast: ['Scenario replaced (same name).', '같은 이름의 시나리오를 바꿨습니다.'],
    maxToast: ['Up to 8 scenarios can be saved.', '시나리오는 최대 8개까지 저장할 수 있습니다.'],
    loadedToast: ['Scenario loaded.', '시나리오를 불러왔습니다.'],
    deletedToast: ['Scenario deleted.', '시나리오를 삭제했습니다.'],
    shareToast: ['Share link copied.', '공유 링크를 복사했습니다.'],
    textToast: ['Summary copied.', '요약을 복사했습니다.'],
    csvToast: ['CSV copied.', 'CSV를 복사했습니다.'],
    shareLoadedToast: ['Shared scenario loaded from the link.', '링크에 담긴 시나리오를 불러왔습니다.'],
    shareFailToast: ['The share link could not be read — showing the default values.', '공유 링크를 읽을 수 없어 기본값을 표시합니다.'],
    stTitle: ['Auto Loan · Lease · TCO summary', '자동차 할부·리스·TCO 요약'],
    stDisclaimer: ['For comparison and planning only — not a quote or financial, tax or legal advice. Everyday Smart Living · come0100-jpg.github.io/auto-loan-lease-lab', '비교·계획 참고용입니다 — 견적이나 금융·세무·법률 자문이 아닙니다. Everyday Smart Living · come0100-jpg.github.io/auto-loan-lease-lab'],

    /* ---- FAQ ---- */
    faqNo: ['FAQ', '자주 묻는 질문'],
    faqTitle: ['How the calculations work', '계산 방식 안내'],
    faq1Q: ['How are cash, loan, lease and long-term rental compared fairly?', '현금·할부·리스·장기렌트는 어떤 기준으로 공정하게 비교하나요?'],
    faq1A: ['Every option is put on the same cash-flow timeline for the contract term. Outflows include the upfront payment, monthly payments and running costs (insurance, vehicle tax and maintenance, except what the rent includes). The opportunity cost of each payment is payment × ((1 + return)^(months left ÷ 12) − 1) at the annual return you choose — what that money could have earned if kept invested. Options that leave you owning the car (cash, loan, lease buyout) are credited with the car\'s expected value at the end (price × residual %). Net cost = total paid + opportunity cost − car value at end. The lowest net cost is highlighted, and the lease is also shown as return vs. buyout.', '네 가지 방법을 계약 기간 동안 같은 현금흐름 위에 올립니다. 지출에는 초기 납입금, 월 납입금, 유지비(보험료·자동차세·정비비, 렌트에 포함된 항목 제외)가 들어갑니다. 각 납입액의 기회비용은 납입액 × ((1 + 수익률)^(남은 개월 ÷ 12) − 1)으로, 선택한 연 수익률로 그 돈을 운용했다면 벌 수 있었던 수익입니다. 만기에 차를 소유하게 되는 방법(현금·할부·리스 인수)은 만기 차량가치(차량가 × 잔존가치 %)를 인정합니다. 순비용 = 총 납입 + 기회비용 − 만기 차량가치. 순비용이 가장 낮은 방법을 강조 표시하며, 리스는 반납과 인수를 모두 보여 줍니다.'],
    faq2Q: ['How is the lease monthly payment calculated? What is a money factor?', '리스 월 납입료는 어떻게 계산되나요? 머니팩터가 뭔가요?'],
    faq2A: ['Lease payment = depreciation + finance fee. Depreciation = (cap cost − residual) ÷ term, where cap cost = vehicle price − down payment (plus fees and the acquisition fee in US mode). Finance fee = (cap cost + residual) × money factor, and money factor = lease APR ÷ 2400 (e.g. 6.5% APR = 0.002708, about (cap cost + residual) × 6.5% ÷ 12). If you enter a dealer quote in the “quoted lease payment” field, that payment is used instead. In US mode sales tax is added to each monthly lease payment; in Korean mode acquisition tax and registration are assumed to be included in the lease payment. At the end of the term, returning adds the disposition fee (US), while buying out adds the residual value — and the car then counts as your asset.', '리스 월 납입료 = 감가상각 + 금융수수료입니다. 감가상각 = (총리스료 − 잔존가치) ÷ 기간이고, 총리스료 = 차량 가격 − 선수금(미국 모드에서는 부대비용·취득 수수료 포함)입니다. 금융수수료 = (총리스료 + 잔존가치) × 머니팩터이며, 머니팩터 = 리스 APR ÷ 2400입니다(예: APR 6.5% = 0.002708, 대략 (총리스료 + 잔존가치) × 6.5% ÷ 12). “월 리스료”에 딜러 견적을 입력하면 계산값 대신 그 금액을 사용합니다. 미국 모드에서는 매월 리스료에 판매세를 더하고, 한국 모드에서는 취득세·등록비가 리스료에 포함된 것으로 봅니다. 만기에 반납하면 반납 수수료(미국)가, 인수하면 잔존가치가 더해지며 차는 내 자산이 됩니다.'],
    faq3Q: ['Which taxes and fees are included in Korean and US mode?', '한국 모드와 미국 모드에는 어떤 세금·수수료가 포함되나요?'],
    faq3A: ['Korean mode (한국어): acquisition tax for a passenger car is 7% (acquisition tax + local education tax), with presets for a compact car (4%) and an EV reduction (7% with a reduction of up to 1,400,000 KRW — check the current cap and period at purchase). Registration costs (bond purchase, agency fees) are added for buying; on a lease they are assumed to be included in the lease payment; on long-term rental, insurance and vehicle tax are included when the toggle is on. Annual vehicle tax is about 520,000 KRW for a 2,000cc car (200 KRW per cc plus a 30% local education tax); the TCO tab can calculate it from displacement with the age reduction (5% a year from year 3, up to 50%). US mode (English): sales tax varies by state; on a purchase it is added to the price, on a lease it is charged on each monthly payment. Acquisition and disposition fees apply to leases.', '한국 모드: 승용차 취득세율은 7%(취득세 + 지방교육세)이며, 경차 4%, 전기차 감면(7% 기준 최대 140만 원 감면 — 한도·기간은 구매 시점에 확인) 프리셋이 있습니다. 구입 시에는 공채·등록 대행 등록 부대비용이 더해지고, 리스에서는 리스료에 포함된 것으로 보며, 장기렌트는 토글을 켜면 보험료·자동차세가 렌트료에 포함됩니다. 연 자동차세는 2,000cc 기준 약 52만 원(200원/cc + 지방교육세 30%)이고, 2번 탭에서 차령별 경감(3년차부터 매년 5%, 최대 50%)을 반영해 배기량으로 계산할 수 있습니다. 미국 모드: 판매세는 주마다 다르며, 구입 시에는 가격에 더하고 리스에서는 매월 납입료에 붙입니다. 취득 수수료·반납 수수료는 리스에 적용됩니다.'],
    faq4Q: ['How are TCO, depreciation and the buyout vs. return breakeven calculated?', 'TCO·감가상각·인수 vs 반납 손익분기는 어떻게 계산되나요?'],
    faq4A: ['Car value after year 1 = price × (1 − first-year depreciation %); each later year multiplies the previous value by (1 − annual depreciation %). Cumulative outlays add up the purchase price (cash) or down payment plus loan installments (loan), acquisition tax, registration fees, fuel or charging, insurance, vehicle tax and maintenance (which grows by the rate you set each year). Net TCO at a year = (price − car value) + acquisition tax & fees + interest paid so far + running costs — equal to cumulative outlays + the loan balance still owed − car value, so a loan that is not yet paid off does not make early years look negative. For the buyout vs. return check, the contract residual (price × residual % from tab 1) is the buyout price. Returning costs the disposition fee plus the expected excess mileage and damage you enter. Buying out is compared with returning and buying a similar car at market value: breakeven market price = contract residual − return costs. If the expected market value (from the depreciation curve) is above it, buying out is cheaper.', '1년 뒤 차량가치 = 가격 × (1 − 1년차 감가율)이고, 이후 매년 전년 가치 × (1 − 연 감가율)입니다. 누적 지출에는 차값(현금은 전액, 할부는 선수금 + 할부 기간 월 납입금), 취득세, 등록 부대비용, 유류비·충전비, 보험료, 자동차세, 정비비(입력한 비율로 매년 증가)가 합산됩니다. 순 TCO = (차량가 − 차량가치) + 취득세·부대비용 + 지금까지 낸 이자 + 누적 유지비입니다(누적 지출 + 남은 대출 잔액 − 차량가치와 같습니다). 인수 vs 반납 비교에서 인수 가격은 계약 잔존가치(1번 탭의 차량가 × 잔존가치 %)이고, 반납하면 반납 수수료와 입력한 초과주행·손상 비용이 듭니다. 반납 후 같은 차를 사려면 시장가를 다시 내야 하므로, 손익분기 시장가 = 계약 잔존가치 − 반납 비용입니다. 감가곡선으로 구한 만기 예상 시장가가 이보다 높으면 인수가 더 유리합니다.'],
    faq5Q: ['How do early payoff, refinancing breakeven and early-termination penalties work?', '중도상환·대환 손익분기·조기 해지 위약금은 어떻게 계산되나요?'],
    faq5A: ['Remaining interest if you do nothing = monthly payment × months remaining − balance. Paying a lump sum now costs a fee (lump sum × fee %). With “keep payment · shorten term”, the same payment clears the smaller balance sooner: months = −ln(1 − balance × i ÷ payment) ÷ ln(1 + i). With “keep term · lower payment”, the payment is recalculated over the remaining months. Net saving = (remaining interest before − after) − fee. Refinancing recalculates the payment on the same balance and months at the new rate; monthly saving = old payment − new payment; breakeven month = refinance cost ÷ monthly saving (rounded up), and the net gain is the interest saved over the remaining term minus the cost. Lease/rental early termination = remaining payments × penalty rate + depreciation compensation; the same screen shows what a loan payoff fee (balance × fee %) would have been, and the difference from the remaining payments.', '그대로 둘 때 남은 이자 = 월 납입금 × 남은 개월 − 잔액입니다. 지금 목돈을 갚으면 그 금액 × 요율의 중도상환수수료가 듭니다. “월 납입 유지 · 기간 단축”은 같은 납입금으로 줄어든 잔액을 더 빨리 갚으며, 개월 = −ln(1 − 잔액 × i ÷ 납입금) ÷ ln(1 + i)입니다. “기간 유지 · 월 납입 감소”는 남은 기간으로 월 납입금을 다시 계산합니다. 순절감액 = (상환 전 남은 이자 − 상환 후 남은 이자) − 수수료입니다. 대환은 같은 잔액·같은 남은 기간에 새 금리로 월 납입금을 다시 계산하며, 월 절감액 = 기존 월 납입금 − 새 월 납입금, 손익분기 개월 = 대환 비용 ÷ 월 절감액(올림), 순이익 = 남은 기간 절감 이자 − 비용입니다. 리스·렌트 조기 해지 위약금 = 남은 납입액 × 위약금률 + 감가 보전금이며, 같은 화면에서 같은 잔액의 할부 중도상환수수료(잔액 × 요율)와 남은 납입액 대비 차이를 함께 보여 줍니다.'],
    faq6Q: ['Is my data saved anywhere? Is this financial advice?', '입력한 정보는 어디에 저장되나요? 금융 자문인가요?'],
    faq6A: ['All calculations run inside your browser. Your inputs, saved scenarios, currency, language and theme are kept only in this device\'s localStorage, and a share link puts your inputs in the URL itself — nothing is uploaded. Only anonymous page views and button-click statistics are collected by Google Analytics (G-DNGVSZ3SN9); the amounts you enter are never sent. This tool is for education and comparison; actual quotes, contract terms, taxes and penalties depend on the lender, lessor, dealer, region and date, and nothing here is financial, tax or legal advice. Related tools: Fuel, EV & Commute Cost Lab for fuel/charging costs, Pay & Loan Lab for loan repayment methods, and Compound Interest, Dividend & FIRE Lab for what the money you save could grow to.', '모든 계산은 브라우저 안에서 실행됩니다. 입력값·저장 시나리오·통화·언어·테마는 이 기기의 localStorage에만 남고, 공유 링크는 입력값을 주소 안에 담을 뿐 어디에도 업로드하지 않습니다. Google Analytics(G-DNGVSZ3SN9)로 익명 페이지 조회·버튼 클릭 통계만 수집하며 입력한 금액은 전송되지 않습니다. 이 도구는 교육·비교용이며, 실제 견적·계약 조건·세금·위약금은 금융사·리스사·딜러·지역·시점에 따라 다릅니다. 금융·세무·법률 자문이 아닙니다. 함께 보면 좋은 도구: 연료비·충전비는 Fuel, EV & Commute Cost Lab, 대출 상환 방식은 Pay & Loan Lab, 아낀 돈의 복리 성장은 Compound Interest, Dividend & FIRE Lab에서 확인할 수 있습니다.'],

    /* ---- Gear ---- */
    gearNo: ['GEAR', '추천 용품'],
    gearTitle: ['Car care picks for a lower running cost', '유지비를 아끼는 차량용품'],
    gearSub: ['Optional picks from AliExpress that pair with this calculator — a code scanner, a dash cam, a car vacuum, a tire pressure gauge and a trunk organizer.', '이 계산기와 함께 쓰기 좋은 알리익스프레스 용품 — 차량 진단 스캐너, 블랙박스, 차량용 청소기, 타이어 공기압 게이지, 트렁크 정리함입니다.'],
    gearCta: ['View on AliExpress ↗', '알리익스프레스에서 보기 ↗'],
    disclosure: ['Disclosure: As an AliExpress Affiliate, we earn from qualifying purchases at no extra cost to you. 고지: 이 사이트는 알리익스프레스 제휴 프로그램에 참여하고 있으며, 자격 있는 구매가 발생하면 추가 비용 없이 수수료를 받습니다.', 'Disclosure: As an AliExpress Affiliate, we earn from qualifying purchases at no extra cost to you. 고지: 이 사이트는 알리익스프레스 제휴 프로그램에 참여하고 있으며, 자격 있는 구매가 발생하면 추가 비용 없이 수수료를 받습니다.'],
    gear1Cat: ['Code scanner', '차량 진단 스캐너'],
    gear1Name: ['LAUNCH CReader529 OBD2 Code Reader — Check-Engine Light & Fault Codes', 'LAUNCH CReader529 OBD2 차량 진단 스캐너 — 엔진 경고등·고장 코드 확인'],
    gear1Desc: ['Read and clear engine fault codes and check readiness before a repair bill surprises you.', '정비소에 가기 전에 엔진 고장 코드를 읽고 지우며 점검 항목을 확인해 보세요.'],
    gear2Cat: ['Dash cam', '블랙박스'],
    gear2Name: ['Kowankit HD 1080P Dash Camera — G-Sensor & Loop Recording', 'Kowankit HD 1080P 블랙박스 — G센서·루프 녹화'],
    gear2Desc: ['A front camera keeps a record for insurance claims and helps you avoid no-claim surprises.', '보험 처리가 필요할 때 기록이 남아 있고, 사고 예방에도 도움이 됩니다.'],
    gear3Cat: ['Car vacuum', '차량용 청소기'],
    gear3Name: ['29,000Pa Cordless Handheld Car Vacuum — USB Rechargeable', '29,000Pa 무선 핸디형 차량용 청소기 — USB 충전'],
    gear3Desc: ['Keep the interior clean between professional washes — a small upkeep cost that protects resale value.', '전문 세차 사이사이 내부를 청결하게 유지해 잔존가치를 지켜 줍니다.'],
    gear4Cat: ['Tire pressure gauge', '타이어 공기압 게이지'],
    gear4Name: ['TG105 Digital Tire Pressure Gauge — LCD, High Precision', 'TG105 디지털 타이어 공기압 게이지 — LCD 고정밀'],
    gear4Desc: ['Correct tire pressure saves fuel or battery range and helps tires last longer.', '적정 공기압은 연료·배터리 효율을 지키고 타이어 수명을 늘려 줍니다.'],
    gear5Cat: ['Trunk organizer', '트렁크 정리함'],
    gear5Name: ['Oxford Foldable Car Trunk Organizer — 4 Pockets, Adjustable Straps', '옥스퍼드 접이식 트렁크 정리함 — 4포켓·조절 스트랩'],
    gear5Desc: ['Keep emergency kit, cables and shopping bags in one place so the trunk stays tidy for the next residual value check.', '비상용품·케이블·장바구니를 한곳에 정리해 트렁크를 깔끔하게 유지하세요.'],

    /* ---- Footer ---- */
    footerText1: ['Auto Loan vs. Lease & TCO Lab — a free car-finance comparison calculator by Everyday Smart Living', '자동차 할부·리스·TCO 랩 — Everyday Smart Living이 만든 무료 자동차 금융 비교 계산기'],
    legalPrivacy: ['Privacy Policy', '개인정보처리방침'],
    legalTerms: ['Terms of Use', '이용약관'],
    legalContact: ['Contact', '문의하기'],
    footerShop: ['Digital downloads & templates', '디지털 상품·템플릿'],
    footerShopNote: ['Printable planners, budget trackers, 4K wallpapers and video loops made by the same studio.', '같은 스튜디오가 만든 인쇄용 플래너·예산 트래커·4K 배경화면·영상 루프.'],
    browseStore: ['Browse the whole store', '전체 상품 보기'],
    footerAlso: ['Also from Everyday Smart Living', 'Everyday Smart Living의 다른 도구'],
    footerNote: ['All calculations run inside your browser and the values you enter are never sent anywhere. Store links go to Gumroad and product links may be AliExpress affiliate links; your inputs are not shared with them. Only anonymous page-view and interaction statistics are collected by Google Analytics (G-DNGVSZ3SN9). Results are educational estimates based on the assumptions you enter — not a quote, not financial, tax or legal advice, and not a guarantee of savings.', '모든 계산은 브라우저 안에서 실행되며 입력한 값은 어디에도 전송되지 않습니다. 상품 링크는 Gumroad 또는 알리익스프레스 제휴 링크일 수 있으며 입력값은 공유되지 않습니다. Google Analytics(G-DNGVSZ3SN9)로 익명 페이지 조회·상호작용 통계만 수집합니다. 결과는 입력한 가정에 기반한 교육용 추정치로, 견적이나 금융·세무·법률 자문이 아니며 절감을 보장하지 않습니다.'],
    footerTagline: ['Know the whole cost before you sign.', '계약하기 전에, 총비용부터 확인하세요.']
  };

  var I18N = { en: {}, ko: {} };
  (function () {
    for (var k in STR) {
      if (Object.prototype.hasOwnProperty.call(STR, k)) {
        I18N.en[k] = STR[k][0];
        I18N.ko[k] = STR[k][1];
      }
    }
  })();

  var META_TEXT = {
    en: {
      title: 'Auto Loan vs. Lease & TCO Lab — Car Loan, Lease, Long-Term Rental & Total Cost of Ownership Calculator',
      desc: 'Free calculator comparing paying cash, a car loan (installment), a lease and long-term rental — monthly payment, upfront cost, buyout or return total spend, and opportunity cost. Simulate 3- and 5-year total cost of ownership with a depreciation curve, fuel, insurance, vehicle tax and maintenance, find the buyout vs. return breakeven, and check early payoff, refinance breakeven and early-termination penalties. Save scenarios, share a link, export CSV and print a one-page PDF report. Everything runs in your browser.'
    },
    ko: {
      title: '자동차 할부·리스·장기렌트 vs 총소유비용(TCO) 계산기 — 현금·할부·리스 비교, 감가상각, 중도상환·대환 계산',
      desc: '현금·할부·리스·장기렌트를 월 납입금, 초기 납입금, 만기 인수/반납 총지출, 기회비용까지 같은 기준으로 비교하는 무료 계산기입니다. 감가상각 곡선으로 3년·5년 총소유비용(TCO)과 인수 vs 반납 손익분기를 계산하고, 중도상환 이자 절감액·대환 손익분기 개월·리스/장기렌트 조기 해지 위약금을 확인할 수 있습니다. 시나리오 저장·비교·공유 링크·CSV·1페이지 PDF 리포트를 지원하며 모든 계산은 브라우저 안에서 실행됩니다.'
    }
  };

  /* =====================================================================
   * 3. State & helpers
   * ===================================================================== */

  var state = {
    lang: 'en',
    theme: 'light',
    cur: 'KRW',
    tab: 'loan-vs-lease',
    initialized: false,
    lvRes: null,
    tcoRes: null,
    ppRes: null,
    scenarios: [],
    timersMeta: {}
  };

  function $(id) { return document.getElementById(id); }
  function qs(sel) { return document.querySelector(sel); }
  function qsa(sel) { return Array.prototype.slice.call(document.querySelectorAll(sel)); }
  function radioVal(name, fallback) {
    var el = document.querySelector('input[name="' + name + '"]:checked');
    return el ? el.value : fallback;
  }
  function setRadio(name, value) {
    var el = document.querySelector('input[name="' + name + '"][value="' + value + '"]');
    if (el) { el.checked = true; }
  }
  function clamp(v, lo, hi) { return Math.min(hi, Math.max(lo, v)); }
  function fin(v, d) { var n = Number(v); return isFinite(n) ? n : d; }
  function esc(s) {
    return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }
  function t(key) {
    var v = I18N[state.lang] && I18N[state.lang][key];
    return v !== undefined ? v : (I18N.en[key] !== undefined ? I18N.en[key] : key);
  }
  function tpl(key, vars) {
    var s = t(key);
    return s.replace(/\{(\w+)\}/g, function (m, name) {
      return (vars && vars[name] !== undefined) ? String(vars[name]) : m;
    });
  }
  function num(id) { var el = $(id); var v = el ? parseFloat(el.value) : NaN; return isFinite(v) ? v : 0; }
  function setText(id, text) { var el = $(id); if (el) { el.textContent = text; } }
  function setHTML(id, html) { var el = $(id); if (el) { el.innerHTML = html; } }
  function track(name, params) {
    try {
      if (typeof window.gtag === 'function') { window.gtag('event', name, params || {}); }
    } catch (e) { /* ignore */ }
  }
  function debounce(key, fn, ms) {
    if (state.timersMeta[key]) { clearTimeout(state.timersMeta[key]); }
    state.timersMeta[key] = setTimeout(function () {
      state.timersMeta[key] = null;
      fn();
    }, ms);
  }
  var toastTimer = null;
  function showToast(msg) {
    var el = $('toast');
    if (!el) {
      el = document.createElement('div');
      el.id = 'toast'; el.className = 'toast'; el.setAttribute('role', 'status');
      document.body.appendChild(el);
    }
    el.textContent = msg;
    el.classList.add('show');
    if (toastTimer) { clearTimeout(toastTimer); }
    toastTimer = setTimeout(function () { el.classList.remove('show'); }, 2600);
  }
  function copyText(text, toastMsg) {
    function fallback() {
      try {
        var ta = document.createElement('textarea');
        ta.value = text; ta.setAttribute('readonly', ''); ta.style.position = 'fixed'; ta.style.left = '-9999px';
        document.body.appendChild(ta); ta.select();
        var ok = document.execCommand('copy');
        document.body.removeChild(ta);
        showToast(ok ? toastMsg : t('copyFailMsg'));
      } catch (e) { showToast(t('copyFailMsg')); }
    }
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(function () {
        showToast(toastMsg);
      }).catch(fallback);
    } else { fallback(); }
  }
  function readStore(key) {
    try { return JSON.parse(localStorage.getItem(key) || 'null'); } catch (e) { return null; }
  }
  function writeStore(key, obj) {
    try { localStorage.setItem(key, JSON.stringify(obj)); } catch (e) { /* ignore */ }
  }
  function clone(o) { return JSON.parse(JSON.stringify(o)); }

  /* ---- Formatting ---- */
  function trim1(x) { return String(Math.round(x * 10) / 10); }
  function fmtNumber(v) { return Math.round(v).toLocaleString('en-US'); }
  function fmtDecimal(v) { return (Math.round(v * 100) / 100).toLocaleString('en-US', { maximumFractionDigits: 2 }); }
  function fmtMoney(v) {
    if (!isFinite(v)) { return '—'; }
    var neg = v < 0;
    var a = Math.abs(v);
    var s = state.cur === 'USD' ? ('$' + fmtNumber(a)) : ('₩' + fmtNumber(a));
    return (neg ? '−' : '') + s;
  }
  function fmtCompact(v) {
    if (!isFinite(v)) { return '—'; }
    var neg = v < 0;
    var a = Math.abs(v);
    var s;
    if (state.cur === 'USD') {
      if (a >= 1e9) { s = '$' + trim1(a / 1e9) + 'B'; }
      else if (a >= 1e6) { s = '$' + trim1(a / 1e6) + 'M'; }
      else if (a >= 1e4) { s = '$' + trim1(a / 1e3) + 'K'; }
      else { s = '$' + fmtNumber(a); }
    } else {
      if (a >= 1e12) { s = trim1(a / 1e12) + '조 원'; }
      else if (a >= 1e8) { s = trim1(a / 1e8) + '억 원'; }
      else if (a >= 1e4) { s = fmtNumber(a / 1e4) + '만 원'; }
      else { s = '₩' + fmtNumber(a); }
    }
    return (neg ? '−' : '') + s;
  }
  function fmtAxis(v) {
    if (!isFinite(v)) { return ''; }
    if (state.cur === 'USD') {
      if (v >= 1e9) { return '$' + trim1(v / 1e9) + 'B'; }
      if (v >= 1e6) { return '$' + trim1(v / 1e6) + 'M'; }
      if (v >= 1e3) { return '$' + trim1(v / 1e3) + 'K'; }
      return '$' + Math.round(v);
    }
    if (v >= 1e12) { return trim1(v / 1e12) + '조'; }
    if (v >= 1e8) { return trim1(v / 1e8) + '억'; }
    if (v >= 1e4) { return trim1(v / 1e4) + '만'; }
    return String(Math.round(v));
  }
  function pct1(v) { return String(Math.round(v * 10) / 10); }
  function fmtMf(mf) { return String(Math.round(mf * 1e6) / 1e6); }
  function fmtMonths(n) { return String(Math.ceil(n - 1e-9)); }

  /* =====================================================================
   * 4. Pure calculations (also exposed as window.ALLL for verification)
   * ===================================================================== */

  function pmt(P, annualPct, n) {
    P = Math.max(0, fin(P, 0));
    n = Math.max(0, Math.round(fin(n, 0)));
    if (P <= 0 || n <= 0) { return 0; }
    var i = Math.max(0, fin(annualPct, 0)) / 1200;
    if (i === 0) { return P / n; }
    return P * i / (1 - Math.pow(1 + i, -n));
  }

  function balanceAfter(P, annualPct, n, k) {
    P = Math.max(0, fin(P, 0));
    n = Math.max(1, Math.round(fin(n, 1)));
    k = clamp(Math.round(fin(k, 0)), 0, n);
    if (P <= 0) { return 0; }
    var i = Math.max(0, fin(annualPct, 0)) / 1200;
    if (i === 0) { return P * (1 - k / n); }
    var m = pmt(P, annualPct, n);
    var b = P * Math.pow(1 + i, k) - m * (Math.pow(1 + i, k) - 1) / i;
    return Math.max(0, b);
  }

  function monthsToClear(B, annualPct, payment) {
    B = Math.max(0, fin(B, 0));
    payment = Math.max(0, fin(payment, 0));
    if (B <= 0) { return 0; }
    var i = Math.max(0, fin(annualPct, 0)) / 1200;
    if (i === 0) { return payment > 0 ? B / payment : Infinity; }
    if (payment <= B * i) { return Infinity; }
    return -Math.log(1 - B * i / payment) / Math.log(1 + i);
  }

  /* Korean annual vehicle tax (비영업용 승용): 80/140/200 KRW per cc + 30% local
   * education tax; from year 3 of ownership (age) reduced 5% a year, max 50%. */
  function krAutoTax(cc, yearNo) {
    cc = Math.max(0, fin(cc, 0));
    if (cc <= 0) { return 0; }
    var perCc = cc <= 1000 ? 80 : (cc <= 1600 ? 140 : 200);
    var y = Math.max(1, Math.round(fin(yearNo, 1)));
    var red = Math.min(0.5, 0.05 * Math.max(0, y - 2));
    var tax = cc * perCc * (1 - red) * 1.3;
    return Math.round(tax / 10) * 10;
  }

  /* ---- 4.1 Cash vs. loan vs. lease vs. long-term rental ---- */
  function computeLoanVsLease(inp, mode) {
    mode = mode === 'en' ? 'en' : 'ko';
    var n = TERMS.indexOf(Number(inp.term)) !== -1 ? Number(inp.term) : 48;
    var price = Math.max(0, fin(inp.price, 0));
    var residualPct = clamp(fin(inp.residualPct, 0), 0, 100);
    var residual = price * residualPct / 100;
    var down = Math.max(0, fin(inp.down, 0));
    var apr = clamp(fin(inp.apr, 0), 0, 30);
    var leaseApr = clamp(fin(inp.leaseApr, 0), 0, 30);
    var quoted = Math.max(0, fin(inp.leaseMonthly, 0));
    var rentMonthly = Math.max(0, fin(inp.rentMonthly, 0));
    var rentInc = !!inp.rentIncludes;
    var taxRate = clamp(fin(inp.taxRate, 0), 0, 30);
    var taxDiscount = mode === 'en' ? 0 : Math.max(0, fin(inp.taxDiscount, 0));
    var fees = Math.max(0, fin(inp.fees, 0));
    var acqFee = mode === 'en' ? Math.max(0, fin(inp.acqFee, 0)) : 0;
    var dispFee = mode === 'en' ? Math.max(0, fin(inp.dispFee, 0)) : 0;
    var insurance = Math.max(0, fin(inp.insurance, 0));
    var maint = Math.max(0, fin(inp.maint, 0));
    var autotax = Math.max(0, fin(inp.autotax, 0));
    var retPct = clamp(fin(inp.returnRate, 0), 0, 30);

    var acqTax = Math.max(0, price * taxRate / 100 - taxDiscount);
    var runM = insurance / 12 + maint / 12 + autotax / 12;
    var g = Math.pow(1 + retPct / 100, 1 / 12) - 1;

    function zeros() { var a = []; for (var k = 0; k <= n; k++) { a.push(0); } return a; }
    function finish(key, out, asset) {
      var total = 0, oc = 0;
      for (var k = 0; k <= n; k++) {
        var v = out[k];
        total += v;
        if (v !== 0) { oc += v * (Math.pow(1 + g, n - k) - 1); }
      }
      return { key: key, total: total, oc: oc, asset: asset, net: total + oc - asset, outflows: out };
    }
    function cumOf(out) {
      var c = [], s = 0;
      for (var k = 0; k <= n; k++) { s += out[k]; c.push(s); }
      return c;
    }

    /* Cash */
    var outCash = zeros();
    outCash[0] = price + acqTax + fees;
    for (var k1 = 1; k1 <= n; k1++) { outCash[k1] += runM; }
    var cash = finish('cash', outCash, residual);
    cash.monthlyPay = 0; cash.upfront = price + acqTax + fees;

    /* Loan */
    var totalCost = price + acqTax + fees;
    var loanUpfront = Math.min(down, totalCost);
    var financed = Math.max(0, totalCost - loanUpfront);
    var loanMonthly = pmt(financed, apr, n);
    var loanInterest = Math.max(0, loanMonthly * n - financed);
    var outLoan = zeros();
    outLoan[0] = loanUpfront;
    for (var k2 = 1; k2 <= n; k2++) { outLoan[k2] += loanMonthly + runM; }
    var loan = finish('loan', outLoan, residual);
    loan.monthlyPay = loanMonthly; loan.upfront = loanUpfront;

    /* Lease */
    var downLease = Math.min(down, price);
    var capCost = price + (mode === 'en' ? (fees + acqFee) : 0) - downLease;
    if (capCost < residual) { capCost = residual; }
    var mf = leaseApr / 2400;
    var dep = (capCost - residual) / n;
    var finFee = (capCost + residual) * mf;
    var calcMonthly = dep + finFee;
    var baseMonthly = quoted > 0 ? quoted : calcMonthly;
    var leaseMonthly = mode === 'en' ? baseMonthly * (1 + taxRate / 100) : baseMonthly;

    var outLeaseRet = zeros();
    outLeaseRet[0] = downLease;
    for (var k3 = 1; k3 <= n; k3++) { outLeaseRet[k3] += leaseMonthly + runM; }
    outLeaseRet[n] += dispFee;
    var leaseReturn = finish('leaseReturn', outLeaseRet, 0);
    leaseReturn.monthlyPay = leaseMonthly; leaseReturn.upfront = downLease;

    var outLeaseBuy = zeros();
    outLeaseBuy[0] = downLease;
    for (var k4 = 1; k4 <= n; k4++) { outLeaseBuy[k4] += leaseMonthly + runM; }
    outLeaseBuy[n] += residual;
    var leaseBuyout = finish('leaseBuyout', outLeaseBuy, residual);
    leaseBuyout.monthlyPay = leaseMonthly; leaseBuyout.upfront = downLease;

    /* Long-term rental */
    var deposit = down;
    var rentRun = (rentInc ? 0 : (insurance / 12 + autotax / 12)) + maint / 12;
    var outRent = zeros();
    outRent[0] = deposit;
    for (var k5 = 1; k5 <= n; k5++) { outRent[k5] += rentMonthly + rentRun; }
    outRent[n] -= deposit;
    var rent = finish('rent', outRent, 0);
    rent.monthlyPay = rentMonthly; rent.upfront = deposit;

    var options = { cash: cash, loan: loan, leaseReturn: leaseReturn, leaseBuyout: leaseBuyout, rent: rent };
    var order = ['cash', 'loan', 'leaseReturn', 'leaseBuyout', 'rent'];
    var rank = ['cash', 'loan', 'leaseReturn', 'rent'];
    var sorted = rank.slice().sort(function (a, b) { return options[a].net - options[b].net; });
    var best = sorted[0], second = sorted[1];
    var diff = options[second].net - options[best].net;
    var tie = Math.abs(diff) <= Math.abs(options[best].net) * 0.01;

    return {
      mode: mode, n: n, years: n / 12, price: price, residualPct: residualPct, residual: residual,
      acqTax: acqTax, fees: fees, down: down, downLease: downLease, deposit: deposit,
      apr: apr, leaseApr: leaseApr, mf: mf, taxRate: taxRate, taxDiscount: taxDiscount,
      acqFee: acqFee, dispFee: dispFee, insurance: insurance, maint: maint, autotax: autotax, runM: runM,
      returnRate: retPct, financed: financed, loanInterest: loanInterest, totalCost: totalCost,
      lease: { capCost: capCost, dep: dep, finFee: finFee, calcMonthly: calcMonthly, quoted: quoted, monthlyBase: baseMonthly, monthly: leaseMonthly, mf: mf, taxOnLease: mode === 'en' },
      options: options, order: order, rank: rank, best: best, second: second, diff: diff, tie: tie,
      cum: { cash: cumOf(outCash), loan: cumOf(outLoan), leaseReturn: cumOf(outLeaseRet), rent: cumOf(outRent) }
    };
  }

  /* ---- 4.2 3 / 5-year TCO, depreciation, buyout vs. return ---- */
  function computeTco(inp, ctx) {
    ctx = ctx || {};
    var mode = ctx.mode === 'en' ? 'en' : 'ko';
    var lv = ctx.lv || {};
    var price = Math.max(0, fin(inp.price, 0));
    var down = Math.max(0, fin(inp.down, 0));
    var finance = inp.finance === 'cash' ? 'cash' : 'loan';
    var apr = clamp(fin(inp.apr, 0), 0, 30);
    var term = TERMS.indexOf(Number(inp.term)) !== -1 ? Number(inp.term) : 48;
    var d1 = clamp(fin(inp.d1, 0), 0, 80);
    var d2 = clamp(fin(inp.d2, 0), 0, 60);
    var fuel = Math.max(0, fin(inp.fuel, 0));
    var insurance = Math.max(0, fin(inp.insurance, 0));
    var maint = Math.max(0, fin(inp.maint, 0));
    var maintGrowth = clamp(fin(inp.maintGrowth, 0), 0, 50);
    var cc = Math.max(0, fin(inp.cc, 0));
    var autoTaxAuto = !!inp.autoTaxAuto;
    var autotaxManual = Math.max(0, fin(inp.autotax, 0));
    var returnExtra = Math.max(0, fin(inp.returnExtra, 0));

    var lvTaxRate = clamp(fin(lv.taxRate, 0), 0, 30);
    var lvTaxDiscount = mode === 'en' ? 0 : Math.max(0, fin(lv.taxDiscount, 0));
    var lvFees = Math.max(0, fin(lv.fees, 0));
    var lvPrice = Math.max(0, fin(lv.price, 0));
    var lvResidualPct = clamp(fin(lv.residualPct, 0), 0, 100);
    var lvTerm = TERMS.indexOf(Number(lv.term)) !== -1 ? Number(lv.term) : 48;
    var lvDispFee = mode === 'en' ? Math.max(0, fin(lv.dispFee, 0)) : 0;

    var acqTax = Math.max(0, price * lvTaxRate / 100 - lvTaxDiscount);
    var fees = lvFees;
    var totalCost = price + acqTax + fees;
    var upfront = finance === 'cash' ? totalCost : Math.min(down, totalCost);
    var financed = finance === 'cash' ? 0 : Math.max(0, totalCost - upfront);
    var monthlyPay = finance === 'cash' ? 0 : pmt(financed, apr, term);

    function taxForYear(y) {
      if (autoTaxAuto && mode === 'ko') { return krAutoTax(cc, y); }
      return autotaxManual;
    }

    var iMonth = apr / 1200;
    var bal = financed;
    var cum = { outlays: upfront, interest: 0, fuel: 0, ins: 0, tax: 0, maint: 0 };
    var rows = [];
    for (var m = 1; m <= TCO_YEARS * 12; m++) {
      var y = Math.ceil(m / 12);
      if (m <= term && financed > 0) {
        var intr = bal * iMonth;
        var princ = monthlyPay - intr;
        if (princ < 0) { princ = 0; }
        if (princ > bal) { princ = bal; }
        bal = Math.max(0, bal - princ);
        cum.interest += intr;
        cum.outlays += monthlyPay;
      }
      var maintY = maint * Math.pow(1 + maintGrowth / 100, y - 1);
      var taxY = taxForYear(y);
      cum.fuel += fuel / 12;
      cum.ins += insurance / 12;
      cum.tax += taxY / 12;
      cum.maint += maintY / 12;
      cum.outlays += fuel / 12 + insurance / 12 + taxY / 12 + maintY / 12;
      if (m % 12 === 0) {
        var value = price * (1 - d1 / 100) * Math.pow(1 - d2 / 100, y - 1);
        rows.push({
          year: y, value: value, dep: price - value,
          interest: cum.interest, fuel: cum.fuel, ins: cum.ins, tax: cum.tax, maint: cum.maint,
          outlays: cum.outlays,
          net: (price - value) + acqTax + fees + cum.interest + cum.fuel + cum.ins + cum.tax + cum.maint
        });
      }
    }

    /* Buyout vs. return breakeven (based on tab 1 term / residual / price) */
    var ty = lvTerm / 12;
    var contractResidual = lvPrice * lvResidualPct / 100;
    var marketAtEnd = lvPrice * (1 - d1 / 100) * Math.pow(1 - d2 / 100, ty - 1);
    var returnCost = lvDispFee + returnExtra;
    var breakeven = contractResidual - returnCost;
    var boDiff = marketAtEnd - breakeven;
    var boVerdict = Math.abs(boDiff) <= Math.max(1, lvPrice * 0.001) ? 'even' : (boDiff > 0 ? 'buyout' : 'return');

    var y3 = rows[2], y5 = rows[4];
    return {
      mode: mode, price: price, down: down, finance: finance, apr: apr, term: term,
      d1: d1, d2: d2, fuel: fuel, insurance: insurance, maint: maint, maintGrowth: maintGrowth,
      cc: cc, autoTaxAuto: autoTaxAuto, autotaxManual: autotaxManual, returnExtra: returnExtra,
      acqTax: acqTax, fees: fees, totalCost: totalCost, upfront: upfront, financed: financed, monthlyPay: monthlyPay,
      rows: rows, y3: y3, y5: y5,
      running5: y5.fuel + y5.ins + y5.tax + y5.maint,
      taxYear1: taxForYear(1),
      buyout: {
        term: lvTerm, years: ty, residualPct: lvResidualPct, contractResidual: contractResidual, marketAtEnd: marketAtEnd,
        returnCost: returnCost, dispFee: lvDispFee, extra: returnExtra, breakeven: breakeven,
        diff: boDiff, verdict: boVerdict
      }
    };
  }

  /* ---- 4.3 Early payoff, refinance, early termination ---- */
  function computePrepayment(inp) {
    var B = Math.max(0, fin(inp.balance, 0));
    var rate = clamp(fin(inp.rate, 0), 0, 30);
    var n = Math.round(clamp(fin(inp.remain, 1), 1, 120));
    var feeRate = clamp(fin(inp.feeRate, 0), 0, 10);
    var extra = clamp(fin(inp.extra, 0), 0, B);
    var mode = inp.mode === 'reduce' ? 'reduce' : 'shorten';
    var newRate = clamp(fin(inp.newRate, 0), 0, 30);
    var newFee = Math.max(0, fin(inp.newFee, 0));
    var etMonthly = Math.max(0, fin(inp.etMonthly, 0));
    var etTerm = Math.round(clamp(fin(inp.etTerm, 1), 1, 120));
    var etElapsed = Math.round(clamp(fin(inp.etElapsed, 0), 0, etTerm));
    var etPenalty = clamp(fin(inp.etPenalty, 0), 0, 100);
    var etDep = Math.max(0, fin(inp.etDep, 0));
    var etType = inp.etType === 'rent' ? 'rent' : 'lease';

    var m0 = pmt(B, rate, n);
    var intBefore = Math.max(0, m0 * n - B);

    /* Prepayment */
    var fee = extra * feeRate / 100;
    var B1 = Math.max(0, B - extra);
    var n1, m1, intAfter;
    if (mode === 'shorten') {
      if (B1 <= 0) { n1 = 0; m1 = 0; intAfter = 0; }
      else { n1 = monthsToClear(B1, rate, m0); m1 = m0; intAfter = isFinite(n1) ? Math.max(0, m0 * n1 - B1) : intBefore; }
    } else {
      n1 = n; m1 = pmt(B1, rate, n); intAfter = Math.max(0, m1 * n - B1);
    }
    var interestSaved = intBefore - intAfter;
    var netSaved = interestSaved - fee;

    /* Refinance */
    var mNew = pmt(B, newRate, n);
    var intNew = Math.max(0, mNew * n - B);
    var monthlySaving = m0 - mNew;
    var grossSaved = intBefore - intNew;
    var refiNet = grossSaved - newFee;
    var be = monthlySaving > 1e-9 ? Math.ceil(newFee / monthlySaving) : null;
    var beBeyond = be !== null && be > n;

    /* Early termination */
    var remaining = etTerm - etElapsed;
    var remainPay = remaining * etMonthly;
    var penalty = remainPay * etPenalty / 100 + etDep;
    var savedByExit = remainPay - penalty;
    var loanPayoffFee = B * feeRate / 100;

    /* Chart: cumulative remaining interest, months 0..n */
    var keep = [0], prepay = [fee], refi = [newFee];
    var iM = rate / 1200, nI = newRate / 1200;
    var balK = B, balP = B1, payP = (mode === 'shorten' ? m0 : m1), balR = B;
    for (var k = 1; k <= n; k++) {
      var ik = balK > 1e-9 ? balK * iM : 0;
      if (balK > 1e-9) {
        var pk = m0 - ik; if (pk < 0) { pk = 0; } if (pk > balK) { pk = balK; }
        balK -= pk;
      }
      keep.push(keep[k - 1] + ik);

      var ip = (balP > 1e-9 && payP > 0) ? balP * iM : 0;
      if (balP > 1e-9 && payP > 0) {
        var pp = payP - ip; if (pp < 0) { pp = 0; } if (pp > balP) { pp = balP; }
        balP -= pp;
      }
      prepay.push(prepay[k - 1] + ip);

      var ir = (balR > 1e-9 && mNew > 0) ? balR * nI : 0;
      if (balR > 1e-9 && mNew > 0) {
        var pr = mNew - ir; if (pr < 0) { pr = 0; } if (pr > balR) { pr = balR; }
        balR -= pr;
      }
      refi.push(refi[k - 1] + ir);
    }

    return {
      B: B, rate: rate, n: n, feeRate: feeRate, extra: extra, fee: fee, B1: B1,
      m0: m0, intBefore: intBefore, mode: mode, n1: n1, m1: m1, intAfter: intAfter,
      interestSaved: interestSaved, netSaved: netSaved,
      newRate: newRate, newFee: newFee, mNew: mNew, intNew: intNew, monthlySaving: monthlySaving,
      grossSaved: grossSaved, refiNet: refiNet, be: be, beBeyond: beBeyond,
      remainPay: remainPay, penalty: penalty, savedByExit: savedByExit,
      et: { type: etType, monthly: etMonthly, term: etTerm, elapsed: etElapsed, remaining: remaining, remainPay: remainPay, penaltyRate: etPenalty, dep: etDep, penalty: penalty, savedByExit: savedByExit },
      loanPayoffFee: loanPayoffFee,
      chart: { keep: keep, prepay: prepay, refi: refi }
    };
  }

  /* =====================================================================
   * 5. Charts (inline SVG, no libraries)
   * ===================================================================== */

  function niceCeil(v) {
    if (!(v > 0)) { return 1; }
    var exp = Math.floor(Math.log10(v));
    var f = v / Math.pow(10, exp);
    var nf;
    if (f <= 1) { nf = 1; }
    else if (f <= 2) { nf = 2; }
    else if (f <= 2.5) { nf = 2.5; }
    else if (f <= 5) { nf = 5; }
    else { nf = 10; }
    return nf * Math.pow(10, exp);
  }

  function renderChart(el, opt) {
    if (!el) { return; }
    var W = 640, H = 250, padL = 48, padR = 12, padT = 12, padB = 28;
    var n = opt.x.length;
    if (n < 2) { el.innerHTML = ''; return; }
    var maxV = 0;
    for (var s = 0; s < opt.series.length; s++) {
      var vals = opt.series[s].values;
      for (var k = 0; k < vals.length; k++) {
        if (vals[k] > maxV) { maxV = vals[k]; }
      }
    }
    var yMax = niceCeil(maxV);
    function px(i) { return padL + (W - padL - padR) * (i / (n - 1)); }
    function py(v) { return H - padB - (Math.max(0, v) / yMax) * (H - padT - padB); }
    var parts = [];
    for (var g = 0; g <= 4; g++) {
      var gv = yMax * g / 4;
      var gy = py(gv);
      parts.push('<line class="grid" x1="' + padL + '" y1="' + gy.toFixed(1) + '" x2="' + (W - padR) + '" y2="' + gy.toFixed(1) + '"></line>');
      parts.push('<text class="axis-text" x="' + (padL - 6) + '" y="' + (gy + 3.5).toFixed(1) + '" text-anchor="end">' + esc(fmtAxis(gv)) + '</text>');
    }
    var step = Math.max(1, Math.ceil((n - 1) / 6));
    for (var xi = 0; xi < n; xi += step) {
      parts.push('<text class="axis-text" x="' + px(xi).toFixed(1) + '" y="' + (H - 8) + '" text-anchor="middle">' + esc(opt.xLabel(xi)) + '</text>');
    }
    if ((n - 1) % step !== 0) {
      parts.push('<text class="axis-text" x="' + px(n - 1).toFixed(1) + '" y="' + (H - 8) + '" text-anchor="end">' + esc(opt.xLabel(n - 1)) + '</text>');
    }
    for (var a = 0; a < opt.series.length; a++) {
      var sr = opt.series[a];
      if (!sr.fill) { continue; }
      var d = 'M' + px(0).toFixed(1) + ',' + py(0).toFixed(1);
      for (var i1 = 0; i1 < n; i1++) { d += ' L' + px(i1).toFixed(1) + ',' + py(sr.values[i1]).toFixed(1); }
      d += ' L' + px(n - 1).toFixed(1) + ',' + py(0).toFixed(1) + ' Z';
      parts.push('<path class="' + sr.fill + '" d="' + d + '"></path>');
    }
    for (var b = 0; b < opt.series.length; b++) {
      var ln = opt.series[b];
      var dl = '';
      for (var i2 = 0; i2 < n; i2++) {
        dl += (i2 === 0 ? 'M' : ' L') + px(i2).toFixed(1) + ',' + py(ln.values[i2]).toFixed(1);
      }
      parts.push('<path class="' + ln.cls + (ln.dash ? ' dashed' : '') + '" d="' + dl + '"></path>');
      var lx = px(n - 1), ly = py(ln.values[n - 1]);
      var dotCls = ln.cls === 'line-1' ? '1' : ln.cls === 'line-2' ? '2' : ln.cls === 'line-4' ? '4' : '3';
      parts.push('<circle class="dot-' + dotCls + '" cx="' + lx.toFixed(1) + '" cy="' + ly.toFixed(1) + '" r="3.5"></circle>');
    }
    el.innerHTML = '<svg class="chart-svg" viewBox="0 0 ' + W + ' ' + H + '" preserveAspectRatio="xMidYMid meet" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="' + esc(opt.aria || 'chart') + '">' + parts.join('') + '</svg>';
  }

  /* =====================================================================
   * 6. Inputs: normalize, read, write, currency symbols
   * ===================================================================== */

  var SYM_IDS = ['lv-price-sym', 'lv-down-sym', 'lv-fees-sym', 'lv-lease-monthly-sym', 'lv-rent-monthly-sym', 'lv-tax-discount-sym', 'lv-acq-fee-sym', 'lv-disp-fee-sym', 'lv-insurance-sym', 'lv-maint-sym', 'lv-autotax-sym',
    'tco-price-sym', 'tco-down-sym', 'tco-fuel-sym', 'tco-insurance-sym', 'tco-maint-sym', 'tco-autotax-sym', 'tco-autotax-sym2', 'tco-return-extra-sym',
    'pp-balance-sym', 'pp-extra-sym', 'pp-new-fee-sym', 'pp-et-monthly-sym', 'pp-et-dep-sym'];

  function applyCurrencySymbols() {
    var sym = state.cur === 'USD' ? '$' : '₩';
    for (var i = 0; i < SYM_IDS.length; i++) {
      var el = $(SYM_IDS[i]);
      if (el) { el.textContent = sym; }
    }
    var tag = state.cur === 'USD' ? '$ USD' : '₩ KRW';
    setText('cur-label', tag);
    setText('lv-cur-tag', tag); setText('tco-cur-tag', tag); setText('pp-cur-tag', tag);
  }

  function normalizeLv(o) {
    o = o || {};
    return {
      price: Math.max(0, fin(o.price, 0)),
      term: TERMS.indexOf(Number(o.term)) !== -1 ? Number(o.term) : 48,
      residualPct: clamp(fin(o.residualPct, 0), 0, 100),
      down: Math.max(0, fin(o.down, 0)),
      apr: clamp(fin(o.apr, 0), 0, 30),
      leaseApr: clamp(fin(o.leaseApr, 0), 0, 30),
      leaseMonthly: Math.max(0, fin(o.leaseMonthly, 0)),
      rentMonthly: Math.max(0, fin(o.rentMonthly, 0)),
      rentIncludes: o.rentIncludes !== false,
      taxRate: clamp(fin(o.taxRate, 0), 0, 30),
      taxDiscount: Math.max(0, fin(o.taxDiscount, 0)),
      fees: Math.max(0, fin(o.fees, 0)),
      acqFee: Math.max(0, fin(o.acqFee, 0)),
      dispFee: Math.max(0, fin(o.dispFee, 0)),
      insurance: Math.max(0, fin(o.insurance, 0)),
      maint: Math.max(0, fin(o.maint, 0)),
      autotax: Math.max(0, fin(o.autotax, 0)),
      returnRate: clamp(fin(o.returnRate, 0), 0, 30)
    };
  }

  function normalizeTco(o) {
    o = o || {};
    return {
      price: Math.max(0, fin(o.price, 0)),
      down: Math.max(0, fin(o.down, 0)),
      finance: o.finance === 'cash' ? 'cash' : 'loan',
      apr: clamp(fin(o.apr, 0), 0, 30),
      term: TERMS.indexOf(Number(o.term)) !== -1 ? Number(o.term) : 48,
      d1: clamp(fin(o.d1, 0), 0, 80),
      d2: clamp(fin(o.d2, 0), 0, 60),
      fuel: Math.max(0, fin(o.fuel, 0)),
      insurance: Math.max(0, fin(o.insurance, 0)),
      cc: Math.max(0, fin(o.cc, 0)),
      autoTaxAuto: !!o.autoTaxAuto,
      autotax: Math.max(0, fin(o.autotax, 0)),
      maint: Math.max(0, fin(o.maint, 0)),
      maintGrowth: clamp(fin(o.maintGrowth, 0), 0, 50),
      returnExtra: Math.max(0, fin(o.returnExtra, 0))
    };
  }

  function normalizePp(o) {
    o = o || {};
    return {
      balance: Math.max(0, fin(o.balance, 0)),
      rate: clamp(fin(o.rate, 0), 0, 30),
      remain: Math.round(clamp(fin(o.remain, 1), 1, 120)),
      feeRate: clamp(fin(o.feeRate, 0), 0, 10),
      extra: Math.max(0, fin(o.extra, 0)),
      mode: o.mode === 'reduce' ? 'reduce' : 'shorten',
      newRate: clamp(fin(o.newRate, 0), 0, 30),
      newFee: Math.max(0, fin(o.newFee, 0)),
      etType: o.etType === 'rent' ? 'rent' : 'lease',
      etMonthly: Math.max(0, fin(o.etMonthly, 0)),
      etElapsed: Math.round(clamp(fin(o.etElapsed, 0), 0, 120)),
      etTerm: Math.round(clamp(fin(o.etTerm, 1), 1, 120)),
      etPenalty: clamp(fin(o.etPenalty, 0), 0, 100),
      etDep: Math.max(0, fin(o.etDep, 0))
    };
  }

  function setVal(id, v) { var el = $(id); if (el) { el.value = (v === null || v === undefined || !isFinite(v)) ? '' : String(v); } }
  function roundMf(mf) { return Math.round(mf * 1e6) / 1e6; }

  function readLv() {
    return normalizeLv({
      price: num('lv-price'), term: num('lv-term'), residualPct: num('lv-residual'), down: num('lv-down'),
      apr: num('lv-apr'), leaseApr: num('lv-lease-apr'), leaseMonthly: num('lv-lease-monthly'), rentMonthly: num('lv-rent-monthly'),
      rentIncludes: $('lv-rent-inc') ? $('lv-rent-inc').checked : true,
      taxRate: num('lv-tax-rate'), taxDiscount: num('lv-tax-discount'), fees: num('lv-fees'), acqFee: num('lv-acq-fee'), dispFee: num('lv-disp-fee'),
      insurance: num('lv-insurance'), maint: num('lv-maint'), autotax: num('lv-autotax'), returnRate: num('lv-return')
    });
  }
  function writeLv(o) {
    o = normalizeLv(o);
    setVal('lv-price', o.price); setVal('lv-term', o.term); setVal('lv-residual', o.residualPct); setVal('lv-down', o.down);
    setVal('lv-apr', o.apr); setVal('lv-lease-apr', o.leaseApr); setVal('lv-mf', roundMf(o.leaseApr / 2400));
    setVal('lv-lease-monthly', o.leaseMonthly); setVal('lv-rent-monthly', o.rentMonthly);
    if ($('lv-rent-inc')) { $('lv-rent-inc').checked = !!o.rentIncludes; }
    setVal('lv-tax-rate', o.taxRate); setVal('lv-tax-discount', o.taxDiscount); setVal('lv-fees', o.fees);
    setVal('lv-acq-fee', o.acqFee); setVal('lv-disp-fee', o.dispFee);
    setVal('lv-insurance', o.insurance); setVal('lv-maint', o.maint); setVal('lv-autotax', o.autotax); setVal('lv-return', o.returnRate);
  }

  function readTco() {
    var autoTaxAuto = $('tco-tax-auto') ? $('tco-tax-auto').checked : false;
    var manual = state.lang === 'ko' ? num('tco-autotax-ko') : num('tco-autotax');
    return normalizeTco({
      price: num('tco-price'), down: num('tco-down'), finance: radioVal('tco-fin', 'loan'), apr: num('tco-apr'), term: num('tco-term'),
      d1: num('tco-d1'), d2: num('tco-d2'), fuel: num('tco-fuel'), insurance: num('tco-insurance'), cc: num('tco-cc'),
      autoTaxAuto: autoTaxAuto, autotax: manual, maint: num('tco-maint'), maintGrowth: num('tco-maint-growth'), returnExtra: num('tco-return-extra')
    });
  }
  function writeTco(o) {
    o = normalizeTco(o);
    setVal('tco-price', o.price); setVal('tco-down', o.down); setRadio('tco-fin', o.finance);
    setVal('tco-apr', o.apr); setVal('tco-term', o.term); setVal('tco-d1', o.d1); setVal('tco-d2', o.d2);
    setVal('tco-fuel', o.fuel); setVal('tco-insurance', o.insurance); setVal('tco-cc', o.cc);
    if ($('tco-tax-auto')) { $('tco-tax-auto').checked = !!o.autoTaxAuto; }
    setVal('tco-autotax', o.autotax); setVal('tco-autotax-ko', o.autotax);
    setVal('tco-maint', o.maint); setVal('tco-maint-growth', o.maintGrowth); setVal('tco-return-extra', o.returnExtra);
  }

  function readPp() {
    return normalizePp({
      balance: num('pp-balance'), rate: num('pp-rate'), remain: num('pp-remain'), feeRate: num('pp-fee-rate'), extra: num('pp-extra'),
      mode: radioVal('pp-mode', 'shorten'), newRate: num('pp-new-rate'), newFee: num('pp-new-fee'),
      etType: radioVal('pp-et-type', 'lease'), etMonthly: num('pp-et-monthly'), etElapsed: num('pp-et-elapsed'), etTerm: num('pp-et-term'),
      etPenalty: num('pp-et-penalty'), etDep: num('pp-et-dep')
    });
  }
  function writePp(o) {
    o = normalizePp(o);
    setVal('pp-balance', o.balance); setVal('pp-rate', o.rate); setVal('pp-remain', o.remain); setVal('pp-fee-rate', o.feeRate); setVal('pp-extra', o.extra);
    setRadio('pp-mode', o.mode); setVal('pp-new-rate', o.newRate); setVal('pp-new-fee', o.newFee);
    setRadio('pp-et-type', o.etType); setVal('pp-et-monthly', o.etMonthly); setVal('pp-et-elapsed', o.etElapsed); setVal('pp-et-term', o.etTerm);
    setVal('pp-et-penalty', o.etPenalty); setVal('pp-et-dep', o.etDep);
  }

  /* =====================================================================
   * 7. Render — Loan vs lease
   * ===================================================================== */

  function optName(key) {
    switch (key) {
      case 'cash': return t('optCash');
      case 'loan': return t('optLoan');
      case 'leaseReturn': return t('optLeaseReturn');
      case 'leaseBuyout': return t('optLeaseBuyout');
      case 'rent': return t('optRent');
    }
    return key;
  }

  function recalcLv(trackIt) {
    var inp = readLv();
    writeStore(STORE_LV, inp);
    var r = computeLoanVsLease(inp, state.lang);
    state.lvRes = { inp: inp, r: r };
    renderLv(inp, r);
    renderReport();
    if (trackIt) { track('lv_calculate', { term: inp.term, tax_rate: inp.taxRate, lang: state.lang }); }
  }

  function renderLv(inp, r) {
    var o = r.options;
    setText('lv-out-best', fmtMoney(o[r.best].net));
    setText('lv-out-status', r.tie ? t('lvTieStatus') : tpl('lvOutStatusTpl', { name: optName(r.best), diff: fmtMoney(r.diff) }));

    var cellKeys = { cash: 'cash', loan: 'loan', leaseReturn: 'leaseret', leaseBuyout: 'leasebuy', rent: 'rent' };
    var subTxt = {
      cash: tpl('lvSubCashTpl', { v: fmtMoney(r.residual) }),
      loan: tpl('lvSubLoanTpl', { m: fmtMoney(o.loan.monthlyPay), i: fmtMoney(r.loanInterest) }),
      leaseReturn: tpl('lvSubLeaseRetTpl', { m: fmtMoney(r.lease.monthly), f: fmtMoney(r.dispFee) }),
      leaseBuyout: tpl('lvSubLeaseBuyTpl', { m: fmtMoney(r.lease.monthly), r: fmtMoney(r.residual) }),
      rent: tpl('lvSubRentTpl', { m: fmtMoney(o.rent.monthlyPay) })
    };
    for (var key in cellKeys) {
      if (!Object.prototype.hasOwnProperty.call(cellKeys, key)) { continue; }
      var suf = cellKeys[key];
      setText('lv-cell-' + suf + '-val', fmtMoney(o[key].net));
      setText('lv-cell-' + suf + '-sub', subTxt[key]);
      var cell = $('lv-cell-' + suf);
      if (cell) { cell.classList.toggle('is-winner', key === r.best); }
      var badge = $('lv-win-' + suf);
      if (badge) { badge.hidden = !(key === r.best); }
    }

    setText('lv-hl-cash', fmtMoney(o.cash.total));
    setText('lv-hl-loan-monthly', fmtMoney(o.loan.monthlyPay));
    setText('lv-hl-loan-interest', fmtMoney(r.loanInterest));
    setText('lv-hl-lease-monthly', fmtMoney(r.lease.monthly));
    setText('lv-hl-lease-return', fmtMoney(o.leaseReturn.total));
    setText('lv-hl-lease-buyout', fmtMoney(o.leaseBuyout.total));
    setText('lv-hl-rent', fmtMoney(o.rent.total));
    setText('lv-hl-best', optName(r.best) + ' · ' + fmtMoney(o[r.best].net));
    var hlSub = r.lease.quoted > 0
      ? t('lvHlQuotedSub') + ' ' + tpl('lvHlSubTpl', { d: fmtMoney(r.lease.dep), f: fmtMoney(r.lease.finFee), mf: fmtMf(r.mf), apr: pct1(r.leaseApr), res: fmtMoney(r.residual), disp: fmtMoney(r.dispFee), dep: fmtMoney(r.deposit) })
      : tpl('lvHlSubTpl', { d: fmtMoney(r.lease.dep), f: fmtMoney(r.lease.finFee), mf: fmtMf(r.mf), apr: pct1(r.leaseApr), res: fmtMoney(r.residual), disp: fmtMoney(r.dispFee), dep: fmtMoney(r.deposit) });
    setText('lv-hl-sub', hlSub);

    /* table */
    var rows = [];
    for (var i = 0; i < r.order.length; i++) {
      var k = r.order[i];
      var it = o[k];
      var isBest = (k === r.best);
      rows.push('<tr' + (isBest ? ' class="is-total"' : '') + '><td>' + esc(optName(k)) + '</td><td>' + esc(fmtMoney(it.upfront)) + '</td><td>' +
        esc(it.monthlyPay > 0 ? fmtMoney(it.monthlyPay) : '—') + '</td><td>' + esc(fmtMoney(it.total)) + '</td><td>' + esc(fmtMoney(it.oc)) + '</td><td>' +
        esc(it.asset > 0 ? fmtMoney(it.asset) : '—') + '</td><td>' + esc(fmtMoney(it.net)) + '</td></tr>');
    }
    setHTML('lv-tbody', rows.join(''));

    /* chart */
    var xs = [];
    for (var m = 0; m <= r.n; m++) { xs.push(m); }
    renderChart($('lv-chart'), {
      x: xs,
      xLabel: function (idx) { return state.lang === 'ko' ? (xs[idx] + '개월') : (xs[idx] + 'm'); },
      series: [
        { cls: 'line-1', values: r.cum.cash },
        { cls: 'line-2', values: r.cum.loan },
        { cls: 'line-3', values: r.cum.leaseReturn },
        { cls: 'line-4', values: r.cum.rent }
      ],
      aria: t('lvChartTitle')
    });
  }

  function buildLvSummaryText(inp, r) {
    var L = [];
    L.push('[' + t('lvTitle') + '] ' + state.cur + ' · ' + r.n + (state.lang === 'ko' ? '개월' : ' months') + ' · ' + t('lvResidualLabel') + ' ' + pct1(r.residualPct) + '%');
    for (var i = 0; i < r.order.length; i++) {
      var k = r.order[i], it = r.options[k];
      L.push('· ' + optName(k) + ': ' + t('lvCellNetLabel') + ' ' + fmtMoney(it.net) + ' (' + t('lvThTotal') + ' ' + fmtMoney(it.total) + ' · ' + t('lvThOpp') + ' ' + fmtMoney(it.oc) + ' · ' + t('lvThValue') + ' ' + (it.asset > 0 ? fmtMoney(it.asset) : '—') + ')');
    }
    L.push(t('lvHlBest') + ': ' + optName(r.best) + ' ' + fmtMoney(r.options[r.best].net));
    L.push(t('lvHlLoanMonthly') + ': ' + fmtMoney(r.options.loan.monthlyPay) + ' · ' + t('lvHlLoanInterest') + ': ' + fmtMoney(r.loanInterest));
    L.push(t('lvHlLeaseMonthly') + ': ' + fmtMoney(r.lease.monthly) + ' (' + t('lvHlLeaseReturn') + ' ' + fmtMoney(r.options.leaseReturn.total) + ' · ' + t('lvHlLeaseBuyout') + ' ' + fmtMoney(r.options.leaseBuyout.total) + ')');
    return L.join('\n');
  }

  /* =====================================================================
   * 8. Render — TCO
   * ===================================================================== */

  function recalcTco(trackIt) {
    var inp = readTco();
    writeStore(STORE_TCO, inp);
    var lv = readLv();
    var r = computeTco(inp, { mode: state.lang, lv: lv });
    state.tcoRes = { inp: inp, r: r, lv: lv };
    renderTco(inp, r);
    renderReport();
    if (trackIt) { track('tco_calculate', { term: inp.term, d1: inp.d1, d2: inp.d2, finance: inp.finance }); }
  }

  function renderTco(inp, r) {
    var y3 = r.y3, y5 = r.y5;
    setText('tco-out-5', fmtMoney(y5.net));
    setText('tco-out-status', tpl('tcoOutStatusTpl', { v: fmtMoney(y3.net), m: fmtMoney(y3.net / 36) }));

    setText('tco-m-3', fmtMoney(y3.net));
    setText('tco-m-3-sub', tpl('tcoMonthTpl', { v: fmtMoney(y3.net / 36) }));
    setText('tco-m-5', fmtMoney(y5.net));
    setText('tco-m-5-sub', tpl('tcoMonthTpl', { v: fmtMoney(y5.net / 60) }));
    setText('tco-m-dep', fmtMoney(r.price - y5.value));
    setText('tco-m-dep-sub', tpl('tcoDepSubTpl', { v: fmtMoney(y5.value) }));
    setText('tco-m-run', fmtMoney(r.running5));
    setText('tco-m-run-sub', tpl('tcoRunSubTpl', { f: fmtMoney(y5.fuel), i: fmtMoney(y5.ins), t: fmtMoney(y5.tax), m: fmtMoney(y5.maint) }));

    setText('tco-row3-total', fmtMoney(y3.outlays)); setText('tco-row3-value', fmtMoney(y3.value)); setText('tco-row3-net', fmtMoney(y3.net)); setText('tco-row3-monthly', fmtMoney(y3.net / 36));
    setText('tco-row5-total', fmtMoney(y5.outlays)); setText('tco-row5-value', fmtMoney(y5.value)); setText('tco-row5-net', fmtMoney(y5.net)); setText('tco-row5-monthly', fmtMoney(y5.net / 60));

    /* autotax display sync */
    var koTaxField = $('tco-autotax-ko');
    if (koTaxField) {
      koTaxField.readOnly = !!inp.autoTaxAuto;
      if (inp.autoTaxAuto && state.lang === 'ko') { koTaxField.value = String(r.taxYear1); }
    }

    /* buyout vs return */
    var b = r.buyout;
    setText('tco-bo-term', tpl('tcoBoTermTpl', { term: b.term, pct: pct1(b.residualPct), y: b.years }));
    setText('tco-bo-contract', fmtMoney(b.contractResidual));
    setText('tco-bo-market', fmtMoney(b.marketAtEnd));
    setText('tco-bo-return', fmtMoney(b.returnCost));
    setText('tco-bo-breakeven', fmtMoney(b.breakeven));
    if (b.verdict === 'buyout') { setText('tco-bo-verdict', tpl('tcoBoBuyTpl', { diff: fmtMoney(b.diff) })); }
    else if (b.verdict === 'return') { setText('tco-bo-verdict', tpl('tcoBoReturnTpl', { diff: fmtMoney(-b.diff) })); }
    else { setText('tco-bo-verdict', t('tcoBoEvenTxt')); }

    /* chart */
    var xs = [], netArr = [], outArr = [], valArr = [];
    for (var i = 0; i < r.rows.length; i++) {
      xs.push(r.rows[i].year); netArr.push(Math.max(0, r.rows[i].net)); outArr.push(r.rows[i].outlays); valArr.push(r.rows[i].value);
    }
    renderChart($('tco-chart'), {
      x: xs,
      xLabel: function (idx) { return state.lang === 'ko' ? (xs[idx] + '년') : ('Year ' + xs[idx]); },
      series: [
        { cls: 'line-1', fill: 'area-total', values: netArr },
        { cls: 'line-2', values: outArr },
        { cls: 'line-3', dash: true, values: valArr }
      ],
      aria: t('tcoChartTitle')
    });

    /* table */
    var rows = [];
    for (var j = 0; j < r.rows.length; j++) {
      var row = r.rows[j];
      rows.push('<tr' + (row.year === 5 ? ' class="is-total"' : '') + '><td>' + esc(state.lang === 'ko' ? (row.year + '년차') : ('Year ' + row.year)) + '</td><td>' + esc(fmtMoney(row.value)) + '</td><td>' +
        esc(fmtMoney(row.dep)) + '</td><td>' + esc(fmtMoney(row.interest)) + '</td><td>' + esc(fmtMoney(row.fuel)) + '</td><td>' + esc(fmtMoney(row.ins)) + '</td><td>' +
        esc(fmtMoney(row.tax)) + '</td><td>' + esc(fmtMoney(row.maint)) + '</td><td>' + esc(fmtMoney(row.outlays)) + '</td><td>' + esc(fmtMoney(row.net)) + '</td></tr>');
    }
    setHTML('tco-tbody', rows.join(''));
  }

  function buildTcoSummaryText(inp, r) {
    var L = [];
    var y3 = r.y3, y5 = r.y5;
    L.push('[' + t('tcoTitle') + '] ' + state.cur + ' · ' + (r.finance === 'cash' ? t('tcoFinCash') : (t('tcoFinLoan') + ' ' + pct1(r.apr) + '% · ' + r.term + (state.lang === 'ko' ? '개월' : ' mo'))));
    L.push('· ' + t('tcoMetric3') + ': ' + fmtMoney(y3.net) + ' (' + t('tcoThTotal') + ' ' + fmtMoney(y3.outlays) + ' · ' + t('tcoThValue') + ' ' + fmtMoney(y3.value) + ')');
    L.push('· ' + t('tcoMetric5') + ': ' + fmtMoney(y5.net) + ' (' + t('tcoThTotal') + ' ' + fmtMoney(y5.outlays) + ' · ' + t('tcoThValue') + ' ' + fmtMoney(y5.value) + ')');
    L.push('· ' + t('tcoMetricDep') + ': ' + fmtMoney(r.price - y5.value) + ' · ' + t('tcoMetricRun') + ': ' + fmtMoney(r.running5));
    var b = r.buyout;
    var v = b.verdict === 'buyout' ? tpl('tcoBoBuyTpl', { diff: fmtMoney(b.diff) }) : (b.verdict === 'return' ? tpl('tcoBoReturnTpl', { diff: fmtMoney(-b.diff) }) : t('tcoBoEvenTxt'));
    L.push('· ' + t('tcoBoVerdict') + ': ' + v + ' (' + t('tcoBoBreakeven') + ' ' + fmtMoney(b.breakeven) + ' · ' + t('tcoBoMarket') + ' ' + fmtMoney(b.marketAtEnd) + ')');
    return L.join('\n');
  }

  /* =====================================================================
   * 9. Render — Prepayment & refinance
   * ===================================================================== */

  function recalcPp(trackIt) {
    var inp = readPp();
    writeStore(STORE_PP, inp);
    var r = computePrepayment(inp);
    state.ppRes = { inp: inp, r: r };
    renderPp(inp, r);
    renderReport();
    if (trackIt) { track('pp_calculate', { mode: inp.mode, et_type: inp.etType }); }
  }

  function renderPp(inp, r) {
    setText('pp-out-net', fmtMoney(r.netSaved));
    setText('pp-out-status', tpl('ppOutStatusTpl', { s: fmtMoney(r.interestSaved), f: fmtMoney(r.fee) }));

    setText('pp-m-fee', fmtMoney(r.fee));
    setText('pp-m-fee-sub', tpl('ppFeeSubTpl', { r: pct1(r.feeRate), a: fmtMoney(r.extra) }));
    setText('pp-m-saved', fmtMoney(r.interestSaved));
    setText('pp-m-saved-sub', tpl('ppSavedSubTpl', { b: fmtMoney(r.intBefore), a: fmtMoney(r.intAfter) }));
    setText('pp-m-newpay', fmtMoney(r.m1));
    setText('pp-m-newpay-sub', r.mode === 'shorten' ? t('ppSamePay') : tpl('ppLessPayTpl', { v: fmtMoney(Math.max(0, r.m0 - r.m1)) }));
    if (r.mode === 'shorten') {
      setText('pp-m-newterm', r.n1 <= 0 ? t('ppNewTermZero') : tpl('ppNewTermValTpl', { n: fmtMonths(r.n1) }));
      setText('pp-m-newterm-sub', tpl('ppNewTermSubTpl', { old: r.n }));
    } else {
      setText('pp-m-newterm', tpl('ppNewTermValTpl', { n: r.n }));
      setText('pp-m-newterm-sub', t('ppSameTerm'));
    }

    setText('pp-hl-int-before', fmtMoney(r.intBefore));
    setText('pp-hl-int-after', fmtMoney(r.intAfter));
    setText('pp-hl-newpay', fmtMoney(r.m1));
    setText('pp-hl-refi-pay', fmtMoney(r.mNew));
    setText('pp-hl-refi-save', fmtMoney(r.monthlySaving));
    setText('pp-hl-refi-net', fmtMoney(r.refiNet));
    var beTxt;
    if (r.be === null) { beTxt = t('ppBeNone'); }
    else if (r.beBeyond) { beTxt = tpl('ppBeBeyondTpl', { m: r.be, n: r.n }); }
    else { beTxt = tpl('ppBeTpl', { m: r.be }); }
    setText('pp-hl-refi-be', beTxt);
    setText('pp-hl-et-remain', fmtMoney(r.et.remainPay));
    setText('pp-hl-et-penalty', fmtMoney(r.et.penalty));
    setText('pp-hl-et-save', fmtMoney(r.et.savedByExit));
    setText('pp-hl-et-compare', fmtMoney(r.loanPayoffFee));
    setText('pp-hl-best', fmtMoney(r.netSaved));
    setText('pp-hl-sub', tpl('ppHlSubTpl', {
      a: fmtMoney(r.extra), b: fmtMoney(r.B), b1: fmtMoney(r.B1), r: pct1(r.rate), nr: pct1(r.newRate), n: r.n,
      e: r.et.elapsed, t: r.et.term, rem: r.et.remaining
    }));

    var xs = [];
    for (var k = 0; k <= r.n; k++) { xs.push(k); }
    renderChart($('pp-chart'), {
      x: xs,
      xLabel: function (idx) { return state.lang === 'ko' ? (xs[idx] + '개월') : (xs[idx] + 'm'); },
      series: [
        { cls: 'line-1', values: r.chart.keep },
        { cls: 'line-2', values: r.chart.prepay },
        { cls: 'line-3', dash: true, values: r.chart.refi }
      ],
      aria: t('ppChartTitle')
    });
  }

  function buildPpSummaryText(inp, r) {
    var L = [];
    L.push('[' + t('ppTitle') + '] ' + state.cur + ' · ' + tpl('ppHlSubTpl', {
      a: fmtMoney(r.extra), b: fmtMoney(r.B), b1: fmtMoney(r.B1), r: pct1(r.rate), nr: pct1(r.newRate), n: r.n,
      e: r.et.elapsed, t: r.et.term, rem: r.et.remaining
    }));
    L.push('· ' + t('ppOutLabel') + ': ' + fmtMoney(r.netSaved) + ' (' + t('ppMetricSaved') + ' ' + fmtMoney(r.interestSaved) + ' − ' + t('ppMetricFee') + ' ' + fmtMoney(r.fee) + ')');
    L.push('· ' + t('ppHlNewPay') + ': ' + fmtMoney(r.m1) + ' · ' + t('ppMetricNewTerm') + ': ' + (r.mode === 'shorten' ? (r.n1 <= 0 ? t('ppNewTermZero') : tpl('ppNewTermValTpl', { n: fmtMonths(r.n1) })) : tpl('ppNewTermValTpl', { n: r.n })));
    var beTxt = r.be === null ? t('ppBeNone') : (r.beBeyond ? tpl('ppBeBeyondTpl', { m: r.be, n: r.n }) : tpl('ppBeTpl', { m: r.be }));
    L.push('· ' + t('ppHlRefiBe') + ': ' + beTxt + ' · ' + t('ppLRefiPay') + ': ' + fmtMoney(r.mNew) + ' · ' + t('ppHlRefiNet') + ': ' + fmtMoney(r.refiNet));
    L.push('· ' + t('ppHlEtPenalty') + ': ' + fmtMoney(r.et.penalty) + ' (' + t('ppHlEtRemain') + ' ' + fmtMoney(r.et.remainPay) + ' · ' + t('ppHlEtCompare') + ' ' + fmtMoney(r.loanPayoffFee) + ')');
    return L.join('\n');
  }

  /* =====================================================================
   * 10. Report, scenarios, share, CSV
   * ===================================================================== */

  function kvRow(label, value) {
    return '<div><dt>' + esc(label) + '</dt><dd>' + esc(value) + '</dd></div>';
  }

  function renderReport() {
    if (!state.lvRes || !state.tcoRes || !state.ppRes) { return; }
    var lv = state.lvRes.r, tco = state.tcoRes.r, pp = state.ppRes.r;

    /* Loan vs lease block */
    var lvRows = [];
    lvRows.push(kvRow(t('rpLPrice'), fmtMoney(lv.price) + ' · ' + t('rpLTerm') + ' ' + lv.n + (state.lang === 'ko' ? '개월' : ' mo') + ' · ' + t('lvResidualLabel') + ' ' + pct1(lv.residualPct) + '%'));
    lvRows.push(kvRow(t('rpLBest'), optName(lv.best) + ' · ' + fmtMoney(lv.options[lv.best].net)));
    lvRows.push(kvRow(t('rpLCash'), fmtMoney(lv.options.cash.net)));
    lvRows.push(kvRow(t('rpLLoan'), fmtMoney(lv.options.loan.net)));
    lvRows.push(kvRow(t('rpLLeaseReturn'), fmtMoney(lv.options.leaseReturn.net)));
    lvRows.push(kvRow(t('rpLLeaseBuyout'), fmtMoney(lv.options.leaseBuyout.net)));
    lvRows.push(kvRow(t('rpLRent'), fmtMoney(lv.options.rent.net)));
    lvRows.push(kvRow(t('rpLLoanMonthly'), fmtMoney(lv.options.loan.monthlyPay)));
    lvRows.push(kvRow(t('rpLLoanInterest'), fmtMoney(lv.loanInterest)));
    lvRows.push(kvRow(t('rpLLeaseMonthly'), fmtMoney(lv.lease.monthly)));
    lvRows.push(kvRow(t('rpLResidual'), fmtMoney(lv.residual)));
    lvRows.push(kvRow(t('rpLOppReturn'), pct1(lv.returnRate) + '%'));
    setHTML('rp-lv-list', lvRows.join(''));

    /* TCO block */
    var tcoRows = [];
    tcoRows.push(kvRow(t('rpLTcoMode'), (tco.finance === 'cash' ? t('tcoFinCash') : t('tcoFinLoan') + ' ' + pct1(tco.apr) + '% · ' + tco.term + (state.lang === 'ko' ? '개월' : ' mo'))));
    tcoRows.push(kvRow(t('rpLTco3'), fmtMoney(tco.y3.net) + ' (' + t('tcoThTotal') + ' ' + fmtMoney(tco.y3.outlays) + ')'));
    tcoRows.push(kvRow(t('rpLTco5'), fmtMoney(tco.y5.net) + ' (' + t('tcoThTotal') + ' ' + fmtMoney(tco.y5.outlays) + ')'));
    tcoRows.push(kvRow(t('rpLValue5'), fmtMoney(tco.y5.value)));
    tcoRows.push(kvRow(t('rpLDep5'), fmtMoney(tco.price - tco.y5.value)));
    var b = tco.buyout;
    var bv = b.verdict === 'buyout' ? tpl('tcoBoBuyTpl', { diff: fmtMoney(b.diff) }) : (b.verdict === 'return' ? tpl('tcoBoReturnTpl', { diff: fmtMoney(-b.diff) }) : t('tcoBoEvenTxt'));
    tcoRows.push(kvRow(t('rpLBoVerdict'), bv));
    setHTML('rp-tco-list', tcoRows.join(''));

    /* Prepayment block */
    var ppRows = [];
    ppRows.push(kvRow(t('rpLPpNet'), fmtMoney(pp.netSaved)));
    ppRows.push(kvRow(t('rpLPpFee'), fmtMoney(pp.fee)));
    ppRows.push(kvRow(t('rpLPpTerm'), pp.mode === 'shorten' ? (pp.n1 <= 0 ? t('ppNewTermZero') : tpl('ppNewTermValTpl', { n: fmtMonths(pp.n1) })) : tpl('ppNewTermValTpl', { n: pp.n })));
    ppRows.push(kvRow(t('rpLRefiPay'), fmtMoney(pp.mNew)));
    var beTxt = pp.be === null ? t('ppBeNone') : (pp.beBeyond ? tpl('ppBeBeyondTpl', { m: pp.be, n: pp.n }) : tpl('ppBeTpl', { m: pp.be }));
    ppRows.push(kvRow(t('rpLRefiBe'), beTxt));
    ppRows.push(kvRow(t('rpLRefiNet'), fmtMoney(pp.refiNet)));
    ppRows.push(kvRow(t('rpLEtRemain'), fmtMoney(pp.et.remainPay)));
    ppRows.push(kvRow(t('rpLEtPenalty'), fmtMoney(pp.et.penalty)));
    setHTML('rp-pp-list', ppRows.join(''));

    try {
      var d = new Date();
      var ds = d.toLocaleDateString(state.lang === 'ko' ? 'ko-KR' : 'en-US', { year: 'numeric', month: 'long', day: 'numeric' });
      setText('rp-date', ds);
    } catch (e) { setText('rp-date', ''); }

    renderSaved();
    renderCompare();
  }

  function scenarioFromCurrent(name) {
    return {
      id: 's' + Date.now() + Math.floor(Math.random() * 1000),
      name: name,
      savedAt: new Date().toISOString(),
      cur: state.cur,
      lang: state.lang,
      lv: readLv(),
      tco: readTco(),
      pp: readPp()
    };
  }

  function defaultScenarioName() {
    var inp = readLv();
    var n = state.scenarios.length + 1;
    return tpl('scDefaultNameTpl', { n: n, term: inp.term });
  }

  function saveScenario(name, silent) {
    var nm = (name || '').trim();
    if (!nm) { nm = defaultScenarioName(); }
    var replaced = false;
    var sc = scenarioFromCurrent(nm);
    var idx = -1;
    for (var i = 0; i < state.scenarios.length; i++) {
      if (state.scenarios[i].name === nm) { idx = i; break; }
    }
    if (idx >= 0) {
      sc.id = state.scenarios[idx].id;
      state.scenarios[idx] = sc;
      replaced = true;
    } else {
      if (state.scenarios.length >= MAX_SCENARIOS) {
        showToast(t('maxToast'));
        return false;
      }
      state.scenarios.push(sc);
    }
    writeStore(STORE_SC, state.scenarios);
    renderSaved();
    renderCompare();
    if (!silent) {
      showToast(replaced ? t('replacedToast') : t('savedToast'));
      track('scenario_save', { replaced: replaced, count: state.scenarios.length });
    }
    return true;
  }

  function loadScenario(id) {
    var sc = null;
    for (var i = 0; i < state.scenarios.length; i++) {
      if (state.scenarios[i].id === id) { sc = state.scenarios[i]; break; }
    }
    if (!sc) { return; }
    state.cur = sc.cur === 'USD' ? 'USD' : 'KRW';
    try { localStorage.setItem(STORE_CUR, state.cur); } catch (e) { /* ignore */ }
    applyCurrencySymbols();
    writeLv(sc.lv); writeTco(sc.tco); writePp(sc.pp);
    recalcAll();
    showToast(t('loadedToast'));
    track('scenario_load', { name: sc.name });
  }

  function deleteScenario(id) {
    var out = [];
    for (var i = 0; i < state.scenarios.length; i++) {
      if (state.scenarios[i].id !== id) { out.push(state.scenarios[i]); }
    }
    state.scenarios = out;
    writeStore(STORE_SC, state.scenarios);
    renderSaved();
    renderCompare();
    showToast(t('deletedToast'));
    track('scenario_delete', { count: state.scenarios.length });
  }

  function fmtSavedDate(iso) {
    try {
      var d = new Date(iso);
      var m = d.getMonth() + 1, day = d.getDate();
      var hh = d.getHours(); var mi = d.getMinutes();
      var p = function (x) { return x < 10 ? '0' + x : String(x); };
      return m + '/' + day + ' ' + p(hh) + ':' + p(mi);
    } catch (e) { return ''; }
  }

  function computeScenarioMetrics(sc) {
    var mode = sc.lang === 'en' ? 'en' : 'ko';
    var lvInp = normalizeLv(sc.lv);
    var tcoInp = normalizeTco(sc.tco);
    var ppInp = normalizePp(sc.pp);
    return {
      lv: computeLoanVsLease(lvInp, mode),
      tco: computeTco(tcoInp, { mode: mode, lv: lvInp }),
      pp: computePrepayment(ppInp)
    };
  }

  function renderSaved() {
    var list = $('rp-saved-list');
    if (!list) { return; }
    var empty = $('rp-saved-empty');
    if (!state.scenarios.length) {
      list.innerHTML = '';
      if (empty) { empty.hidden = false; }
      return;
    }
    if (empty) { empty.hidden = true; }
    var html = [];
    var prevCur = state.cur;
    for (var i = 0; i < state.scenarios.length; i++) {
      var sc = state.scenarios[i];
      state.cur = sc.cur === 'USD' ? 'USD' : 'KRW';
      var m = computeScenarioMetrics(sc);
      var meta = tpl('scMetaTpl', { date: fmtSavedDate(sc.savedAt), cur: sc.cur, term: m.lv.n, rate: pct1(m.lv.apr) });
      html.push('<div class="scenario-card" data-id="' + esc(sc.id) + '">' +
        '<div class="scenario-head">' +
        '<div><p class="scenario-name">' + esc(sc.name) + '</p><p class="scenario-meta">' + esc(meta) + '</p></div>' +
        '<div class="scenario-actions">' +
        '<button class="btn btn-sm sc-load" type="button" data-id="' + esc(sc.id) + '">' + esc(t('scLoad')) + '</button>' +
        '<button class="btn btn-sm btn-danger sc-del" type="button" data-id="' + esc(sc.id) + '">' + esc(t('scDelete')) + '</button>' +
        '</div></div>' +
        '<p class="scenario-kpis">' +
        '<span>' + esc(tpl('scKpiBestTpl', { v: optName(m.lv.best) + ' ' + fmtCompact(m.lv.options[m.lv.best].net) })) + '</span>' +
        '<span>' + esc(tpl('scKpiTcoTpl', { v: fmtCompact(m.tco.y5.net) })) + '</span>' +
        '<span>' + esc(tpl('scKpiLoanTpl', { v: fmtCompact(m.lv.options.loan.monthlyPay) })) + '</span>' +
        '</p></div>');
      state.cur = prevCur;
    }
    list.innerHTML = html.join('');
  }

  function renderCompare() {
    var head = $('rp-compare-head');
    var body = $('rp-compare-body');
    var emptyEl = $('rp-compare-empty');
    if (!head || !body) { return; }
    if (!state.scenarios.length) {
      head.innerHTML = '';
      body.innerHTML = '';
      if (emptyEl) { emptyEl.hidden = false; }
      return;
    }
    if (emptyEl) { emptyEl.hidden = true; }
    head.innerHTML = '<tr><th>' + esc(t('rpThName')) + '</th><th>' + esc(t('rpThBest')) + '</th><th>' + esc(t('rpThLowest')) +
      '</th><th>' + esc(t('rpThTco5')) + '</th><th>' + esc(t('rpThLoanPay')) + '</th><th>' + esc(t('rpThRefiBe')) + '</th></tr>';
    var rows = [];
    var prevCur = state.cur;
    for (var i = 0; i < state.scenarios.length; i++) {
      var sc = state.scenarios[i];
      state.cur = sc.cur === 'USD' ? 'USD' : 'KRW';
      var m = computeScenarioMetrics(sc);
      var beTxt = m.pp.be === null ? '—' : (m.pp.beBeyond ? (m.pp.be + '+') : String(m.pp.be));
      rows.push('<tr><td>' + esc(sc.name) + '</td><td>' + esc(optName(m.lv.best)) + '</td><td>' + esc(fmtMoney(m.lv.options[m.lv.best].net)) +
        '</td><td>' + esc(fmtMoney(m.tco.y5.net)) + '</td><td>' + esc(fmtMoney(m.lv.options.loan.monthlyPay)) + '</td><td>' + esc(beTxt) + '</td></tr>');
      state.cur = prevCur;
    }
    body.innerHTML = rows.join('');
  }

  /* ---- Share link ---- */
  function currentInputs() {
    return { cur: state.cur, lv: readLv(), tco: readTco(), pp: readPp() };
  }
  function encodeShare(obj) {
    var json = JSON.stringify(obj);
    var b64 = btoa(unescape(encodeURIComponent(json))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
    return PAGE_URL + '?lang=' + state.lang + '&cur=' + state.cur + '&s=' + b64;
  }
  function decodeShare(s) {
    try {
      var b = String(s).replace(/-/g, '+').replace(/_/g, '/');
      while (b.length % 4) { b += '='; }
      var json = decodeURIComponent(escape(atob(b)));
      var o = JSON.parse(json);
      if (!o || typeof o !== 'object') { return null; }
      return o;
    } catch (e) { return null; }
  }

  /* ---- CSV ---- */
  function buildCsv() {
    var lv = state.lvRes.r, tco = state.tcoRes.r, pp = state.ppRes.r;
    function r2(v) { return Math.round(v * 100) / 100; }
    var out = [];
    out.push('Type,Name,PeriodMonths,Upfront,MonthlyPayment,TotalNominal,OpportunityCost,EndValue,NetCost');
    for (var i = 0; i < lv.order.length; i++) {
      var k = lv.order[i], it = lv.options[k];
      var nm = optName(k);
      if (state.lang === 'ko') { nm = { cash: 'Cash', loan: 'Loan', leaseReturn: 'Lease_Return', leaseBuyout: 'Lease_Buyout', rent: 'Long_Term_Rental' }[k]; }
      out.push(['LV', nm, lv.n, r2(it.upfront), r2(it.monthlyPay), r2(it.total), r2(it.oc), r2(it.asset), r2(it.net)].join(','));
    }
    for (var j = 0; j < tco.rows.length; j++) {
      var row = tco.rows[j];
      out.push(['TCO', 'Year_' + row.year, row.year * 12, '', '', r2(row.outlays), '', r2(row.value), r2(row.net)].join(','));
    }
    out.push(['PP', 'Prepay_Net_Saving', pp.n, '', '', r2(pp.netSaved), '', '', ''].join(','));
    out.push(['PP', 'Refinance_Breakeven_Months', pp.n, '', '', (pp.be === null ? '' : pp.be), '', '', ''].join(','));
    out.push(['PP', 'Early_Termination_Penalty', pp.et.term, '', '', r2(pp.et.penalty), '', '', ''].join(','));
    return out.join('\n');
  }

  function buildSummaryText() {
    var lv = state.lvRes, tco = state.tcoRes, pp = state.ppRes;
    var lines = [t('stTitle') + ' · ' + state.cur + ' · ' + ($('rp-date') ? $('rp-date').textContent : '')];
    lines.push('');
    lines.push(buildLvSummaryText(lv.inp, lv.r));
    lines.push('');
    lines.push(buildTcoSummaryText(tco.inp, tco.r));
    lines.push('');
    lines.push(buildPpSummaryText(pp.inp, pp.r));
    lines.push('');
    lines.push(t('stDisclaimer'));
    return lines.join('\n');
  }

  /* =====================================================================
   * 11. Language / theme / currency / tabs
   * ===================================================================== */

  function updateThemeLabel() {
    var lbl = $('theme-label');
    if (lbl) { lbl.textContent = state.theme === 'dark' ? t('themeLight') : t('themeDark'); }
    var btn = $('theme-toggle');
    if (btn) {
      btn.setAttribute('aria-label', state.theme === 'dark'
        ? (state.lang === 'ko' ? '라이트 테마로 전환' : 'Switch to light theme')
        : (state.lang === 'ko' ? '다크 테마로 전환' : 'Switch to dark theme'));
    }
  }

  function applyLang(lang) {
    state.lang = (lang === 'ko') ? 'ko' : 'en';
    document.documentElement.lang = state.lang;
    var els = qsa('[data-i18n]');
    for (var i = 0; i < els.length; i++) {
      var key = els[i].getAttribute('data-i18n');
      if (!key) { continue; }
      var val = (I18N[state.lang] && I18N[state.lang][key] !== undefined) ? I18N[state.lang][key] : I18N.en[key];
      if (val !== undefined) { els[i].textContent = val; }
    }
    var phEls = qsa('[data-i18n-ph]');
    for (var p = 0; p < phEls.length; p++) {
      var pk = phEls[p].getAttribute('data-i18n-ph');
      if (!pk) { continue; }
      var pv = (I18N[state.lang] && I18N[state.lang][pk] !== undefined) ? I18N[state.lang][pk] : I18N.en[pk];
      if (pv !== undefined) { phEls[p].setAttribute('placeholder', pv); }
    }
    var md = qs('meta[name="description"]');
    if (md) { md.setAttribute('content', META_TEXT[state.lang].desc); }
    var ogt = qs('meta[property="og:title"]');
    if (ogt) { ogt.setAttribute('content', META_TEXT[state.lang].title); }
    var ogd = qs('meta[property="og:description"]');
    if (ogd) { ogd.setAttribute('content', META_TEXT[state.lang].desc); }
    if (state.lang === 'ko') { document.title = META_TEXT.ko.title; } else { document.title = META_TEXT.en.title; }
    var langLabel = $('lang-label');
    if (langLabel) { langLabel.textContent = state.lang === 'ko' ? 'EN' : '한국어'; }
    var langBtn = $('lang-toggle');
    if (langBtn) {
      langBtn.setAttribute('aria-label', state.lang === 'ko' ? 'Switch to English' : '한국어로 전환');
      langBtn.setAttribute('title', state.lang === 'ko' ? 'English' : '한국어');
    }
    updateThemeLabel();
    applyCurrencySymbols();
    recalcAll();
  }

  function applyTheme(theme) {
    state.theme = theme === 'dark' ? 'dark' : 'light';
    if (state.theme === 'dark') { document.documentElement.setAttribute('data-theme', 'dark'); }
    else { document.documentElement.removeAttribute('data-theme'); }
    updateThemeLabel();
  }

  function setCurrency(cur, loadDefaults) {
    state.cur = cur === 'USD' ? 'USD' : 'KRW';
    try { localStorage.setItem(STORE_CUR, state.cur); } catch (e) { /* ignore */ }
    applyCurrencySymbols();
    if (loadDefaults) {
      var d = defaultsFor(state.cur);
      writeLv(d.lv); writeTco(d.tco); writePp(d.pp);
      writeStore(STORE_LV, normalizeLv(d.lv));
      writeStore(STORE_TCO, normalizeTco(d.tco));
      writeStore(STORE_PP, normalizePp(d.pp));
    }
    recalcAll();
  }

  function tabFromLocation() {
    var h = (location.hash || '').replace(/^#/, '').toLowerCase();
    if (TAB_IDS.indexOf(h) !== -1) { return h; }
    try {
      var p = new URLSearchParams(location.search).get('tab');
      if (p && TAB_IDS.indexOf(p.toLowerCase()) !== -1) { return p.toLowerCase(); }
    } catch (e) { /* ignore */ }
    return null;
  }

  function activateTab(tab, opts) {
    if (TAB_IDS.indexOf(tab) === -1) { tab = 'loan-vs-lease'; }
    state.tab = tab;
    var btns = qsa('.tab-btn');
    for (var i = 0; i < btns.length; i++) {
      var on = btns[i].getAttribute('data-tab') === tab;
      btns[i].classList.toggle('active', on);
      btns[i].setAttribute('aria-selected', on ? 'true' : 'false');
      btns[i].tabIndex = on ? 0 : -1;
      if (on) { try { btns[i].scrollIntoView({ block: 'nearest', inline: 'nearest' }); } catch (e) { /* ignore */ } }
    }
    var panels = qsa('.tab-panel');
    for (var j = 0; j < panels.length; j++) {
      var isOn = panels[j].getAttribute('data-panel') === tab;
      panels[j].hidden = !isOn;
      panels[j].classList.toggle('active', isOn);
    }
    var o = opts || {};
    if (!o.silent) {
      try { history.replaceState(null, '', '#' + tab); } catch (e) { location.hash = tab; }
    }
    if (tab === 'report') { renderReport(); }
    if (!o.noTrack && state.initialized) { track('tab_switch', { tab: tab }); }
  }

  function recalcAll() {
    recalcLv(false);
    recalcTco(false);
    recalcPp(false);
  }

  /* =====================================================================
   * 12. Events
   * ===================================================================== */

  function bindEvents() {
    var langBtn = $('lang-toggle');
    if (langBtn) {
      langBtn.addEventListener('click', function () {
        var next = state.lang === 'ko' ? 'en' : 'ko';
        applyLang(next);
        try { localStorage.setItem(STORE_LANG, next); } catch (e) { /* ignore */ }
        track('lang_switch', { lang: next });
      });
    }
    var themeBtn = $('theme-toggle');
    if (themeBtn) {
      themeBtn.addEventListener('click', function () {
        var next = state.theme === 'dark' ? 'light' : 'dark';
        applyTheme(next);
        try { localStorage.setItem(STORE_THEME, next); } catch (e) { /* ignore */ }
        track('theme_switch', { theme: next });
      });
    }
    var curBtn = $('cur-toggle');
    if (curBtn) {
      curBtn.addEventListener('click', function () {
        var next = state.cur === 'KRW' ? 'USD' : 'KRW';
        setCurrency(next, true);
        showToast(tpl('curToast', { cur: next === 'USD' ? '$ USD' : '₩ KRW' }));
        track('cur_switch', { cur: next });
      });
    }
    var tabBtns = qsa('.tab-btn');
    for (var i = 0; i < tabBtns.length; i++) {
      tabBtns[i].addEventListener('click', function () {
        activateTab(this.getAttribute('data-tab'));
      });
      tabBtns[i].addEventListener('keydown', function (e) {
        var idx = TAB_IDS.indexOf(this.getAttribute('data-tab'));
        var next = null;
        if (e.key === 'ArrowRight') { next = TAB_IDS[(idx + 1) % TAB_IDS.length]; }
        else if (e.key === 'ArrowLeft') { next = TAB_IDS[(idx - 1 + TAB_IDS.length) % TAB_IDS.length]; }
        if (next) { e.preventDefault(); activateTab(next); var b = $('tab-btn-' + next); if (b) { b.focus(); } }
      });
    }
    window.addEventListener('hashchange', function () {
      var tb = tabFromLocation();
      if (tb && tb !== state.tab) { activateTab(tb, { silent: true }); }
    });

    /* numeric/text inputs: recalc on input (debounced), track on change */
    function bindInputs(ids, evtName) {
      for (var k = 0; k < ids.length; k++) {
        (function (id) {
          var el = $(id);
          if (!el) { return; }
          el.addEventListener('input', function () { debounce('calc', recalcAll, 120); });
          el.addEventListener('change', function () { recalcAll(); if (evtName) { track(evtName, { field: id }); } });
        })(ids[k]);
      }
    }
    ['tco-autotax', 'tco-autotax-ko'].forEach(function (id) {
      var el = $(id);
      if (!el) { return; }
      el.addEventListener('change', function () {
        var other = id === 'tco-autotax' ? 'tco-autotax-ko' : 'tco-autotax';
        setVal(other, num(id));
      });
    });
    bindInputs(['lv-price', 'lv-residual', 'lv-down', 'lv-apr', 'lv-lease-apr', 'lv-lease-monthly', 'lv-rent-monthly', 'lv-tax-rate', 'lv-tax-discount', 'lv-fees', 'lv-autotax', 'lv-acq-fee', 'lv-disp-fee', 'lv-insurance', 'lv-maint', 'lv-return'], 'lv_input');
    bindInputs(['tco-price', 'tco-down', 'tco-apr', 'tco-d1', 'tco-d2', 'tco-fuel', 'tco-insurance', 'tco-cc', 'tco-maint', 'tco-maint-growth', 'tco-return-extra', 'tco-autotax', 'tco-autotax-ko'], 'tco_input');
    bindInputs(['pp-balance', 'pp-rate', 'pp-remain', 'pp-fee-rate', 'pp-extra', 'pp-new-rate', 'pp-new-fee', 'pp-et-monthly', 'pp-et-elapsed', 'pp-et-term', 'pp-et-penalty', 'pp-et-dep'], 'pp_input');

    /* selects */
    if ($('lv-term')) { $('lv-term').addEventListener('change', function () { recalcLv(true); }); }
    if ($('tco-term')) { $('tco-term').addEventListener('change', function () { recalcTco(true); }); }

    /* money factor <-> lease APR sync */
    if ($('lv-lease-apr')) {
      $('lv-lease-apr').addEventListener('change', function () {
        setVal('lv-mf', roundMf(num('lv-lease-apr') / 2400));
      });
    }
    if ($('lv-mf')) {
      $('lv-mf').addEventListener('change', function () {
        var mf = clamp(num('lv-mf'), 0, 0.125);
        var apr = Math.round(mf * 2400 * 10000) / 10000;
        setVal('lv-lease-apr', apr);
        recalcLv(true);
      });
    }

    /* checkboxes and radios */
    var chks = ['lv-rent-inc', 'tco-tax-auto'];
    for (var c1 = 0; c1 < chks.length; c1++) {
      (function (id) { var el = $(id); if (el) { el.addEventListener('change', function () { recalcAll(); }); } })(chks[c1]);
    }
    var rds = qsa('input[name="tco-fin"], input[name="pp-mode"], input[name="pp-et-type"]');
    for (var r1 = 0; r1 < rds.length; r1++) {
      rds[r1].addEventListener('change', function () { recalcAll(); track('option_switch', { name: this.name, value: this.value }); });
    }

    /* tax presets (Korea) */
    function applyTaxPreset(rate, discount, btn) {
      setVal('lv-tax-rate', rate); setVal('lv-tax-discount', discount);
      var btns = qsa('#panel-loan-vs-lease .preset-btn');
      for (var b = 0; b < btns.length; b++) { btns[b].classList.toggle('is-active', btns[b] === btn); }
      recalcLv(true);
      track('tax_preset', { rate: rate, discount: discount });
    }
    if ($('lv-preset-std')) { $('lv-preset-std').addEventListener('click', function () { applyTaxPreset(7, 0, this); }); }
    if ($('lv-preset-compact')) { $('lv-preset-compact').addEventListener('click', function () { applyTaxPreset(4, 0, this); }); }
    if ($('lv-preset-ev')) { $('lv-preset-ev').addEventListener('click', function () { applyTaxPreset(7, 1400000, this); }); }

    /* depreciation presets */
    function applyDepPreset(d1, d2, btn) {
      setVal('tco-d1', d1); setVal('tco-d2', d2);
      var btns = qsa('#panel-tco .preset-btn');
      for (var b = 0; b < btns.length; b++) { btns[b].classList.toggle('is-active', btns[b] === btn); }
      recalcTco(true);
      track('dep_preset', { d1: d1, d2: d2 });
    }
    if ($('tco-preset-mid')) { $('tco-preset-mid').addEventListener('click', function () { applyDepPreset(18, 11, this); }); }
    if ($('tco-preset-large')) { $('tco-preset-large').addEventListener('click', function () { applyDepPreset(20, 13, this); }); }
    if ($('tco-preset-ev')) { $('tco-preset-ev').addEventListener('click', function () { applyDepPreset(22, 15, this); }); }
    if ($('tco-preset-import')) { $('tco-preset-import').addEventListener('click', function () { applyDepPreset(15, 12, this); }); }

    /* per-tab example buttons */
    if ($('lv-example')) { $('lv-example').addEventListener('click', function () {
      writeLv(defaultsFor(state.cur).lv); recalcLv(true); showToast(t('exampleToast')); track('lv_example', {});
    }); }
    if ($('tco-example')) { $('tco-example').addEventListener('click', function () {
      writeTco(defaultsFor(state.cur).tco); recalcTco(true); showToast(t('exampleToast')); track('tco_example', {});
    }); }
    if ($('pp-example')) { $('pp-example').addEventListener('click', function () {
      writePp(defaultsFor(state.cur).pp); recalcPp(true); showToast(t('exampleToast')); track('pp_example', {});
    }); }

    function saveAndGoReport() {
      var ok = saveScenario('', false);
      if (ok) { activateTab('report'); try { window.scrollTo({ top: 0, behavior: 'smooth' }); } catch (e) { /* ignore */ } }
    }
    if ($('lv-save')) { $('lv-save').addEventListener('click', saveAndGoReport); }
    if ($('tco-save')) { $('tco-save').addEventListener('click', saveAndGoReport); }
    if ($('pp-save')) { $('pp-save').addEventListener('click', saveAndGoReport); }

    if ($('lv-copy')) { $('lv-copy').addEventListener('click', function () {
      copyText(buildLvSummaryText(state.lvRes.inp, state.lvRes.r), t('copyResultToast')); track('copy_result', { tab: 'loan' });
    }); }
    if ($('tco-copy')) { $('tco-copy').addEventListener('click', function () {
      copyText(buildTcoSummaryText(state.tcoRes.inp, state.tcoRes.r), t('copyResultToast')); track('copy_result', { tab: 'tco' });
    }); }
    if ($('pp-copy')) { $('pp-copy').addEventListener('click', function () {
      copyText(buildPpSummaryText(state.ppRes.inp, state.ppRes.r), t('copyResultToast')); track('copy_result', { tab: 'prepayment' });
    }); }

    /* report actions */
    if ($('rp-save')) { $('rp-save').addEventListener('click', function () {
      var nameEl = $('rp-name');
      var ok = saveScenario(nameEl ? nameEl.value : '', false);
      if (ok && nameEl) { nameEl.value = ''; }
    }); }
    if ($('rp-saved-list')) {
      $('rp-saved-list').addEventListener('click', function (e) {
        var btn = e.target.closest ? e.target.closest('button.sc-load, button.sc-del') : null;
        if (!btn) { return; }
        var id = btn.getAttribute('data-id');
        if (btn.classList.contains('sc-load')) { loadScenario(id); }
        else { deleteScenario(id); }
      });
    }
    if ($('rp-share')) { $('rp-share').addEventListener('click', function () {
      copyText(encodeShare(currentInputs()), t('shareToast')); track('share_copy', {});
    }); }
    if ($('rp-copy-text')) { $('rp-copy-text').addEventListener('click', function () {
      copyText(buildSummaryText(), t('textToast')); track('copy_summary_text', {});
    }); }
    if ($('rp-copy-csv')) { $('rp-copy-csv').addEventListener('click', function () {
      copyText(buildCsv(), t('csvToast')); track('copy_csv', {});
    }); }
    if ($('rp-print')) { $('rp-print').addEventListener('click', function () {
      renderReport();
      track('print_report', {});
      try { window.print(); } catch (e) { /* ignore */ }
    }); }

    function exampleScenario(btnId, nameKey, mutate) {
      var el = $(btnId);
      if (!el) { return; }
      el.addEventListener('click', function () {
        var d = defaultsFor(state.cur);
        mutate(d);
        writeLv(d.lv); writeTco(d.tco); writePp(d.pp);
        recalcAll();
        var nm = t(nameKey).replace(/^＋\s*/, '');
        saveScenario(nm, false);
        track('example_scenario', { name: nm });
      });
    }
    exampleScenario('rp-example-a', 'rpExampleA', function () { /* defaults */ });
    exampleScenario('rp-example-b', 'rpExampleB', function (d) {
      d.lv.apr = 0; d.tco.apr = 0; d.lv.leaseApr = 5.5;
    });
    exampleScenario('rp-example-c', 'rpExampleC', function (d) {
      d.lv.apr = 9.5; d.lv.leaseApr = 10.5; d.lv.term = 60; d.lv.residualPct = 45;
      d.tco.apr = 9.5; d.tco.term = 60;
      d.pp.rate = 9.5; d.pp.remain = 48; d.pp.newRate = 5.5; d.pp.newFee = 800000;
    });

    /* affiliate / gumroad / internal tool clicks */
    document.addEventListener('click', function (e) {
      var a = e.target.closest ? e.target.closest('a[data-affiliate], a[data-gumroad], a[data-tool]') : null;
      if (!a) { return; }
      if (a.hasAttribute('data-affiliate')) { track('affiliate_click', { item: a.getAttribute('data-affiliate'), affiliate_tracking_id: AFFILIATE_TRACKING_ID }); }
      if (a.hasAttribute('data-gumroad')) { track('gumroad_click', { item: a.getAttribute('data-gumroad') }); }
      if (a.hasAttribute('data-tool')) { track('tool_click', { tool: a.getAttribute('data-tool') }); }
    });
  }

  function registerServiceWorker() {
    if ('serviceWorker' in navigator && location.protocol === 'https:') {
      try {
        navigator.serviceWorker.register('./sw.js').catch(function () { /* ignore */ });
      } catch (e) { /* ignore */ }
    }
  }

  /* =====================================================================
   * 13. Init
   * ===================================================================== */

  function init() {
    var sp = null;
    try { sp = new URLSearchParams(location.search); } catch (e0) { sp = null; }

    var lang = sp ? sp.get('lang') : null;
    if (lang !== 'ko' && lang !== 'en') {
      try { lang = localStorage.getItem(STORE_LANG); } catch (e2) { lang = null; }
    }
    if (lang !== 'ko' && lang !== 'en') { lang = DEFAULT_LANG; }
    state.lang = lang;

    var theme = null;
    try { theme = localStorage.getItem(STORE_THEME); } catch (e3) { theme = null; }
    applyTheme(theme === 'dark' ? 'dark' : 'light');

    var cur = sp ? (sp.get('cur') || '').toUpperCase() : null;
    if (cur !== 'KRW' && cur !== 'USD') {
      try { cur = localStorage.getItem(STORE_CUR); } catch (e4) { cur = null; }
    }
    if (cur !== 'KRW' && cur !== 'USD') { cur = lang === 'ko' ? 'KRW' : 'USD'; }

    var shared = sp ? sp.get('s') : null;
    var sharedObj = shared ? decodeShare(shared) : null;
    var shareOk = false;
    if (sharedObj) {
      shareOk = true;
      if (sharedObj.cur === 'KRW' || sharedObj.cur === 'USD') { cur = sharedObj.cur; }
    }
    state.cur = cur;

    var d = defaultsFor(state.cur);
    var sLv = sharedObj && sharedObj.lv ? sharedObj.lv : readStore(STORE_LV);
    var sTco = sharedObj && sharedObj.tco ? sharedObj.tco : readStore(STORE_TCO);
    var sPp = sharedObj && sharedObj.pp ? sharedObj.pp : readStore(STORE_PP);
    writeLv(sLv ? normalizeLv(sLv) : d.lv);
    writeTco(sTco ? normalizeTco(sTco) : d.tco);
    writePp(sPp ? normalizePp(sPp) : d.pp);

    var sc = readStore(STORE_SC);
    state.scenarios = Array.isArray(sc) ? sc.filter(function (x) { return x && x.id && x.lv && x.tco && x.pp; }) : [];

    bindEvents();
    state.initialized = true;
    applyLang(state.lang);

    var y = $('year'); if (y) { y.textContent = String(new Date().getFullYear()); }

    var initialTab = tabFromLocation() || 'loan-vs-lease';
    activateTab(initialTab, { silent: true, noTrack: true });

    if (shared) {
      if (shareOk) { showToast(t('shareLoadedToast')); }
      else { showToast(t('shareFailToast')); }
    }

    registerServiceWorker();
  }

  /* Debug / verification hook (pure calculation helpers) */
  window.ALLL = {
    defaultsFor: defaultsFor,
    normalizeLv: normalizeLv,
    normalizeTco: normalizeTco,
    normalizePp: normalizePp,
    computeLoanVsLease: computeLoanVsLease,
    computeTco: computeTco,
    computePrepayment: computePrepayment,
    pmt: pmt,
    balanceAfter: balanceAfter,
    monthsToClear: monthsToClear,
    krAutoTax: krAutoTax,
    niceCeil: niceCeil,
    state: state,
    encodeShare: encodeShare,
    decodeShare: decodeShare,
    buildCsv: buildCsv,
    buildSummaryText: buildSummaryText,
    saveScenario: saveScenario,
    constants: {
      AFFILIATE_TRACKING_ID: AFFILIATE_TRACKING_ID,
      PAGE_URL: PAGE_URL,
      MAX_SCENARIOS: MAX_SCENARIOS,
      TCO_YEARS: TCO_YEARS
    }
  };

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
