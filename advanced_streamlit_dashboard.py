import streamlit as st
import pandas as pd
import numpy as np
import plotly.express as px
import plotly.graph_objects as go
from datetime import datetime
from dateutil.relativedelta import relativedelta

st.set_page_config(page_title="Executive Dashboard", layout="wide")

# ---------------------------------------------------------
# 1. CHUẨN BỊ DỮ LIỆU (DATA MOCKING & PRE-PROCESSING)
# ---------------------------------------------------------
@st.cache_data
def generate_24_months_data():
    """
    Tạo dữ liệu giả lập cho 24 tháng (2 năm 2024, 2025).
    """
    dates = pd.date_range(start="2024-01-01", end="2025-12-31", freq="MS")
    months_str = [f"Tháng {d.month}/{d.year}" for d in dates]
    
    # Định nghĩa các mã chỉ tiêu
    ts_codes = ['TS01_1', 'TS01_2', 'TS03_1', 'TS04_1', 'TS05_1'] # Hệ A, B, Lái xe, LKĐT
    dt_class_codes = ['ĐT01_1', 'ĐT01_2'] 
    dt_grad_codes = ['ĐT03_1'] 
    
    # Sát hạch
    sh_dat = ['SH010101', 'SH020101']
    sh_truot = ['SH010102', 'SH020102']
    
    rev_codes = ['DT01', 'DT02', 'DT04', 'DT05', 'DT06', 'DT08']
    
    cost_materials = ['CP01'] 
    cost_labor = ['CP02']     
    cost_depreciation = ['CP04']
    cost_outsourced = ['CP05'] 
    
    labor_count = ['LD01', 'LD02'] # Tổng lao động, LĐ bình quân
    salary_fund = ['QL'] 
    avg_income = ['TN']  
    
    data = {'Thời gian': dates, 'Kỳ': months_str}
    
    # Generate random data with trend
    n_months = len(dates)
    trend = np.linspace(1, 1.5, n_months) # Tăng trưởng 50% sau 2 năm
    
    for code in ts_codes: data[code] = (np.random.randint(50, 150, size=n_months) * trend).astype(int)
    for code in dt_class_codes: data[code] = (np.random.randint(40, 130, size=n_months) * trend).astype(int)
    for code in dt_grad_codes: data[code] = (np.random.randint(30, 100, size=n_months) * trend).astype(int)
    
    for code in sh_dat: data[code] = (np.random.randint(100, 300, size=n_months) * trend).astype(int)
    for code in sh_truot: data[code] = (np.random.randint(20, 80, size=n_months) * trend).astype(int)
        
    for code in rev_codes: data[code] = np.round(np.random.uniform(500, 1500, size=n_months) * trend, 2)
    
    for code in cost_materials + cost_labor + cost_depreciation + cost_outsourced:
        data[code] = np.round(np.random.uniform(100, 400, size=n_months) * trend, 2)
        
    for code in labor_count: data[code] = (np.random.randint(100, 150, size=n_months)).astype(int)
    for code in salary_fund: data[code] = np.round(np.random.uniform(400, 800, size=n_months) * trend, 2)
    for code in avg_income: data[code] = np.round(np.random.uniform(15, 25, size=n_months) * trend, 2)
        
    df = pd.DataFrame(data)
    df.set_index('Thời gian', inplace=True)
    
    # Cột tổng hợp
    df['Tổng Tuyển sinh'] = df[ts_codes].sum(axis=1)
    df['Tổng Doanh thu'] = df[rev_codes].sum(axis=1)
    df['Tổng Chi phí'] = df[cost_materials + cost_labor + cost_depreciation + cost_outsourced].sum(axis=1)
    df['LN01'] = df['Tổng Doanh thu'] - df['Tổng Chi phí']
    
    return df, ts_codes, dt_class_codes, dt_grad_codes, rev_codes, cost_materials, cost_labor, cost_depreciation, cost_outsourced, sh_dat, sh_truot

df, ts_codes, dt_class_codes, dt_grad_codes, rev_codes, cost_materials, cost_labor, cost_depreciation, cost_outsourced, sh_dat, sh_truot = generate_24_months_data()

# Hàm tính toán Time Intelligence
def calculate_time_intelligence(df, current_date):
    """Tính MoM, YoY, YTD cho tháng được chọn."""
    current_month_data = df.loc[current_date:current_date].sum()
    
    # MoM
    last_month = current_date - relativedelta(months=1)
    if last_month in df.index:
        last_month_data = df.loc[last_month:last_month].sum()
        mom = ((current_month_data - last_month_data) / last_month_data) * 100
    else:
        mom = pd.Series(0, index=current_month_data.index)
        
    # YoY
    last_year = current_date - relativedelta(years=1)
    if last_year in df.index:
        last_year_data = df.loc[last_year:last_year].sum()
        yoy = ((current_month_data - last_year_data) / last_year_data) * 100
    else:
        yoy = pd.Series(0, index=current_month_data.index)
        
    # YTD
    ytd_start = datetime(current_date.year, 1, 1)
    ytd_data = df.loc[ytd_start:current_date].sum()
    
    # YTD Last Year
    ytd_ly_start = datetime(current_date.year - 1, 1, 1)
    ytd_ly_end = datetime(current_date.year - 1, current_date.month, 1)
    if ytd_ly_start in df.index:
        ytd_ly_data = df.loc[ytd_ly_start:ytd_ly_end].sum()
        yoy_ytd = ((ytd_data - ytd_ly_data) / ytd_ly_data) * 100
    else:
        yoy_ytd = pd.Series(0, index=current_month_data.index)
        ytd_ly_data = pd.Series(0, index=current_month_data.index)
        
    return current_month_data, mom, yoy, ytd_data, yoy_ytd, ytd_ly_data

# ---------------------------------------------------------
# 2. CẤU TRÚC GIAO DIỆN (UI/UX LAYOUT)
# ---------------------------------------------------------
st.title("📈 Executive Dashboard - Báo cáo Quản trị")

# Global Slicer
st.sidebar.header("Bộ lọc Toàn cầu")
available_dates = df.index.tolist()
selected_date = st.sidebar.selectbox(
    "Chọn Tháng/Năm", 
    options=available_dates,
    format_func=lambda x: f"Tháng {x.month}/{x.year}",
    index=len(available_dates)-1
)

# Quick Select Buttons (Simulated via Radio)
view_mode = st.sidebar.radio("Chế độ xem KPI", ["Tháng này", "YTD"])

# Lấy dữ liệu Time Intelligence
curr_data, mom, yoy, ytd_data, yoy_ytd, ytd_ly_data = calculate_time_intelligence(df, selected_date)

# Chọn metric dựa trên chế độ xem
if view_mode == "Tháng này":
    metric_data = curr_data
    metric_var = yoy # Hiển thị YoY làm delta chính
    var_label = "YoY"
else:
    metric_data = ytd_data
    metric_var = yoy_ytd
    var_label = "YTD YoY"

# TABS
tab1, tab2, tab3, tab4 = st.tabs(["Màn hình Tổng quan", "Tài chính Doanh nghiệp", "Vận hành", "Nhân sự & Quỹ lương"])

# --- TAB 1: EXECUTIVE OVERVIEW ---
with tab1:
    st.header("Màn hình Tổng quan (Executive Overview)")
    
    col1, col2, col3, col4 = st.columns(4)
    
    def format_kpi(val, is_currency=True):
        return f"{val:,.0f} Trđ" if is_currency else f"{val:,.0f} HV"
        
    with col1:
        st.metric("Tổng Doanh thu", format_kpi(metric_data['Tổng Doanh thu']), f"{metric_var['Tổng Doanh thu']:.1f}% {var_label}")
    with col2:
        # Cost variance: lower is better usually, but Streamlit default is green for positive. Need inverse if we want.
        st.metric("Tổng Chi phí", format_kpi(metric_data['Tổng Chi phí']), f"{metric_var['Tổng Chi phí']:.1f}% {var_label}", delta_color="inverse")
    with col3:
        st.metric("Lợi nhuận (LN01)", format_kpi(metric_data['LN01']), f"{metric_var['LN01']:.1f}% {var_label}")
    with col4:
        st.metric("Tổng Tuyển sinh", format_kpi(metric_data['Tổng Tuyển sinh'], False), f"{metric_var['Tổng Tuyển sinh']:.1f}% {var_label}")
        
    st.subheader("So sánh Xu hướng Doanh thu (Năm nay vs Năm trước)")
    
    # Chuẩn bị dữ liệu cho biểu đồ đường kép
    current_year = selected_date.year
    df_cy = df[df.index.year == current_year]['Tổng Doanh thu'].reset_index()
    df_cy['Tháng'] = df_cy['Thời gian'].dt.month
    
    df_ly = df[df.index.year == current_year - 1]['Tổng Doanh thu'].reset_index()
    df_ly['Tháng'] = df_ly['Thời gian'].dt.month
    
    fig_line = go.Figure()
    fig_line.add_trace(go.Scatter(x=df_cy['Tháng'], y=df_cy['Tổng Doanh thu'], name=f"Doanh thu {current_year}", line=dict(color='blue', width=3)))
    if not df_ly.empty:
        fig_line.add_trace(go.Scatter(x=df_ly['Tháng'], y=df_ly['Tổng Doanh thu'], name=f"Doanh thu {current_year-1}", line=dict(color='gray', width=2, dash='dash')))
        
    fig_line.update_layout(xaxis_title="Tháng", yaxis_title="Triệu đồng", hovermode="x unified")
    st.plotly_chart(fig_line, use_container_width=True)


# --- TAB 2: FINANCIAL VARIANCE ---
with tab2:
    st.header("Tài chính Doanh nghiệp (Financial Variance)")
    
    st.subheader(f"Phân tích Chênh lệch Lợi nhuận (LN01) YTD {current_year} vs YTD {current_year-1}")
    
    # Tính toán Waterfall
    ln_ytd_ly = ytd_ly_data['LN01']
    ln_ytd_cy = ytd_data['LN01']
    
    dt_diff = ytd_data['Tổng Doanh thu'] - ytd_ly_data['Tổng Doanh thu']
    cp_diff = -(ytd_data['Tổng Chi phí'] - ytd_ly_data['Tổng Chi phí']) # Chi phí tăng làm giảm LN
    
    fig_waterfall = go.Figure(go.Waterfall(
        name = "20", orientation = "v",
        measure = ["absolute", "relative", "relative", "total"],
        x = [f"YTD {current_year-1}", "Tác động Doanh thu", "Tác động Chi phí", f"YTD {current_year}"],
        textposition = "outside",
        text = [f"{ln_ytd_ly:,.0f}", f"{dt_diff:,.0f}", f"{cp_diff:,.0f}", f"{ln_ytd_cy:,.0f}"],
        y = [ln_ytd_ly, dt_diff, cp_diff, ln_ytd_cy],
        connector = {"line":{"color":"rgb(63, 63, 63)"}}
    ))
    st.plotly_chart(fig_waterfall, use_container_width=True)
    
    col_c1, col_c2 = st.columns(2)
    
    with col_c1:
        st.subheader("Cơ cấu Doanh thu (YTD)")
        dt_labels = rev_codes
        dt_values = [ytd_data[code] for code in rev_codes]
        fig_dt_donut = go.Figure(data=[go.Pie(labels=dt_labels, values=dt_values, hole=.4)])
        st.plotly_chart(fig_dt_donut, use_container_width=True)
        
    with col_c2:
        st.subheader("Cơ cấu Chi phí (YTD)")
        cp_labels = ['NVL', 'Nhân công', 'Khấu hao', 'Mua ngoài']
        cp_values = [
            ytd_data[cost_materials].sum(),
            ytd_data[cost_labor].sum(),
            ytd_data[cost_depreciation].sum(),
            ytd_data[cost_outsourced].sum()
        ]
        fig_cp_donut = go.Figure(data=[go.Pie(labels=cp_labels, values=cp_values, hole=.4)])
        st.plotly_chart(fig_cp_donut, use_container_width=True)


# --- TAB 3: OPERATION ---
with tab3:
    st.header("Vận hành (Tuyển sinh, Đào tạo & Sát hạch)")
    
    col_o1, col_o2 = st.columns(2)
    
    with col_o1:
        st.subheader("Phễu Chuyển đổi YTD")
        val_ts = ytd_data['Tổng Tuyển sinh']
        val_ml = sum([ytd_data[c] for c in dt_class_codes])
        val_tn = sum([ytd_data[c] for c in dt_grad_codes])
        
        fig_funnel = go.Figure(go.Funnel(
            y = ["Tổng Tuyển sinh", "Mở lớp", "Đạt tốt nghiệp L1"],
            x = [val_ts, val_ml, val_tn],
            textinfo = "value+percent initial"
        ))
        st.plotly_chart(fig_funnel, use_container_width=True)
        
    with col_o2:
        st.subheader("Tỷ lệ Sát hạch (YTD)")
        dat_total = sum([ytd_data[c] for c in sh_dat])
        truot_total = sum([ytd_data[c] for c in sh_truot])
        
        fig_bar = go.Figure(data=[
            go.Bar(name='Đạt', x=['Ô tô', 'Mô tô'], y=[ytd_data['SH010101'], ytd_data['SH020101']]),
            go.Bar(name='Không Đạt', x=['Ô tô', 'Mô tô'], y=[ytd_data['SH010102'], ytd_data['SH020102']])
        ])
        fig_bar.update_layout(barmode='stack')
        st.plotly_chart(fig_bar, use_container_width=True)

    st.subheader("YTD Matrix Table: Lũy kế Tuyển sinh")
    matrix_data = {
        'Hệ': ['Hệ A', 'Hệ B', 'Lái xe', 'LKĐT'],
        'YTD Thực tế': [ytd_data['TS01_1']+ytd_data['TS01_2'], ytd_data['TS03_1'], ytd_data['TS04_1'], ytd_data['TS05_1']],
        'YTD Năm trước': [ytd_ly_data['TS01_1']+ytd_ly_data['TS01_2'], ytd_ly_data['TS03_1'], ytd_ly_data['TS04_1'], ytd_ly_data['TS05_1']]
    }
    df_matrix = pd.DataFrame(matrix_data)
    df_matrix['% YoY'] = ((df_matrix['YTD Thực tế'] - df_matrix['YTD Năm trước']) / df_matrix['YTD Năm trước'] * 100).round(1)
    st.dataframe(df_matrix, use_container_width=True)


# --- TAB 4: HR ---
with tab4:
    st.header("Nhân sự & Quỹ lương")
    
    st.subheader("Tương quan Quỹ lương và Số lượng Lao động (24 tháng)")
    
    fig_hr = go.Figure()
    # Cột Quỹ lương
    fig_hr.add_trace(go.Bar(x=df.index, y=df['QL'], name="Tổng Quỹ lương (QL)", marker_color='royalblue'))
    
    # Đường LĐ bình quân
    fig_hr.add_trace(go.Scatter(x=df.index, y=df['LD02'], name="LĐ Bình quân (LD02)", mode='lines+markers', marker_color='darkorange', yaxis="y2"))
    
    fig_hr.update_layout(
        yaxis=dict(title="Triệu đồng"),
        yaxis2=dict(title="Người", overlaying="y", side="right"),
        hovermode="x unified",
        legend=dict(orientation="h", yanchor="bottom", y=1.02, xanchor="right", x=1)
    )
    st.plotly_chart(fig_hr, use_container_width=True)
