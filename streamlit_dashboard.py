import streamlit as st
import pandas as pd
import numpy as np
import plotly.express as px
import plotly.graph_objects as go

# Cấu hình trang Streamlit
st.set_page_config(page_title="Dashboard Quản trị", layout="wide")

# ---------------------------------------------------------
# 1. XỬ LÝ DỮ LIỆU (DATA PROCESSING) - MOCK DATA GENERATOR
# ---------------------------------------------------------
@st.cache_data
def generate_mock_data():
    """
    Giả lập dữ liệu cho 12 tháng với các mã chỉ tiêu chi tiết.
    - Đơn vị tính: HS/HV (số nguyên), Triệu đồng (số thực).
    """
    months = [f"Tháng {i}/2026" for i in range(1, 13)]
    
    # Định nghĩa các mã chỉ tiêu
    # Nhóm Tuyển sinh (TS - HS/HV)
    ts_codes = ['TS01_1', 'TS01_2', 'TS02_1'] 
    
    # Nhóm Đào tạo (ĐT - HS/HV)
    dt_class_codes = ['ĐT01_1', 'ĐT01_2'] # Đã mở lớp
    dt_grad_codes = ['ĐT03_1'] # Tốt nghiệp L1
    
    # Nhóm Doanh thu (DT - Triệu đồng)
    rev_codes = ['DT01_1', 'DT02_1', 'DT03_1']
    
    # Nhóm Chi phí (CP - Triệu đồng)
    cost_materials = ['CP01'] # Nguyên vật liệu
    cost_labor = ['CP02']     # Nhân công
    cost_outsourced = ['CP05'] # Dịch vụ mua ngoài
    cost_other = ['CP03', 'CP04']
    
    # Nhóm Nhân sự (Triệu đồng/Người)
    salary_fund = ['QL'] # Quỹ lương
    avg_income = ['TN']  # Thu nhập bình quân
    
    # Lợi nhuận trước thuế
    profit_before_tax = ['LN01']
    
    data = {'Tháng': months}
    
    # Generate random data
    for code in ts_codes:
        data[code] = np.random.randint(50, 200, size=12)
        
    for code in dt_class_codes:
        data[code] = np.random.randint(40, 180, size=12)
        
    for code in dt_grad_codes:
        data[code] = np.random.randint(30, 150, size=12)
        
    for code in rev_codes:
        data[code] = np.round(np.random.uniform(500, 2000, size=12), 2)
        
    for code in cost_materials + cost_labor + cost_outsourced + cost_other:
        data[code] = np.round(np.random.uniform(100, 500, size=12), 2)
        
    for code in salary_fund:
        data[code] = np.round(np.random.uniform(300, 800, size=12), 2)
        
    for code in avg_income:
        data[code] = np.round(np.random.uniform(15, 30, size=12), 2)
        
    df = pd.DataFrame(data)
    
    # Tính toán Lợi nhuận trước thuế (Tổng DT - Tổng CP)
    total_rev = df[rev_codes].sum(axis=1)
    total_cost = df[cost_materials + cost_labor + cost_outsourced + cost_other].sum(axis=1)
    df['LN01'] = total_rev - total_cost
    
    # Gom nhóm dữ liệu để dễ sử dụng
    df['Tổng Tuyển sinh'] = df[ts_codes].sum(axis=1)
    df['Tổng Đã mở lớp'] = df[dt_class_codes].sum(axis=1)
    df['Tổng Tốt nghiệp'] = df[dt_grad_codes].sum(axis=1)
    df['Tổng Doanh thu'] = total_rev
    df['Tổng Chi phí'] = total_cost
    df['CP Nguyên vật liệu'] = df[cost_materials].sum(axis=1)
    df['CP Nhân công'] = df[cost_labor].sum(axis=1)
    df['CP Dịch vụ mua ngoài'] = df[cost_outsourced].sum(axis=1)
    
    return df

df = generate_mock_data()

# ---------------------------------------------------------
# 2. CẤU TRÚC DASHBOARD (UI/UX LAYOUT)
# ---------------------------------------------------------
st.title("📊 Dashboard Quản trị Doanh nghiệp (BI)")

# Tạo 4 Tabs
tab1, tab2, tab3, tab4 = st.tabs(["BOD Overview", "Vận hành (Tuyển sinh & ĐT)", "Tài chính", "Nhân sự"])

# --- TAB 1: TỔNG QUAN (BOD OVERVIEW) ---
with tab1:
    st.header("Tổng quan Hoạt động Kinh doanh")
    
    # Tính tổng năm
    total_revenue_ytd = df['Tổng Doanh thu'].sum()
    total_cost_ytd = df['Tổng Chi phí'].sum()
    total_profit_ytd = df['LN01'].sum()
    total_enrollment_ytd = df['Tổng Tuyển sinh'].sum()
    
    col1, col2, col3, col4 = st.columns(4)
    
    with col1:
        st.metric("Tổng Doanh thu", f"{total_revenue_ytd:,.2f} Trđ")
    with col2:
        st.metric("Tổng Chi phí", f"{total_cost_ytd:,.2f} Trđ")
    with col3:
        st.metric("Lợi nhuận trước thuế", f"{total_profit_ytd:,.2f} Trđ")
    with col4:
        st.metric("Tổng Tuyển sinh", f"{total_enrollment_ytd:,.0f} HV")
        
    # Biểu đồ xu hướng cơ bản
    st.subheader("Xu hướng Doanh thu & Lợi nhuận")
    fig_trend = px.line(df, x='Tháng', y=['Tổng Doanh thu', 'LN01'], markers=True, title="Biến động Doanh thu và Lợi nhuận qua các tháng")
    st.plotly_chart(fig_trend, use_container_width=True)

# --- TAB 2: VẬN HÀNH (TUYỂN SINH & ĐÀO TẠO) ---
with tab2:
    st.header("Phân tích Phễu Vận hành (Funnel)")
    
    total_ts = df['Tổng Tuyển sinh'].sum()
    total_class = df['Tổng Đã mở lớp'].sum()
    total_grad = df['Tổng Tốt nghiệp'].sum()
    
    funnel_data = dict(
        number=[total_ts, total_class, total_grad],
        stage=["Tuyển sinh (TS)", "Đã mở lớp (ĐT01)", "Đạt tốt nghiệp L1 (ĐT03)"]
    )
    
    fig_funnel = px.funnel(funnel_data, x='number', y='stage', title="Phễu Vận hành Toàn năm")
    st.plotly_chart(fig_funnel, use_container_width=True)
    
    st.subheader("Chi tiết theo tháng")
    fig_bar_ops = go.Figure(data=[
        go.Bar(name='Tuyển sinh', x=df['Tháng'], y=df['Tổng Tuyển sinh']),
        go.Bar(name='Đã mở lớp', x=df['Tháng'], y=df['Tổng Đã mở lớp']),
        go.Bar(name='Tốt nghiệp', x=df['Tháng'], y=df['Tổng Tốt nghiệp'])
    ])
    fig_bar_ops.update_layout(barmode='group')
    st.plotly_chart(fig_bar_ops, use_container_width=True)

# --- TAB 3: TÀI CHÍNH ---
with tab3:
    st.header("Phân tích Tài chính")
    
    col1, col2 = st.columns(2)
    
    with col1:
        st.subheader("Doanh thu vs Chi phí")
        fig_finance_bar = go.Figure(data=[
            go.Bar(name='Doanh thu (DT)', x=df['Tháng'], y=df['Tổng Doanh thu'], marker_color='#2ca02c'),
            go.Bar(name='Chi phí (CP)', x=df['Tháng'], y=df['Tổng Chi phí'], marker_color='#d62728')
        ])
        fig_finance_bar.update_layout(barmode='group')
        st.plotly_chart(fig_finance_bar, use_container_width=True)
        
    with col2:
        st.subheader("Cơ cấu Chi phí")
        cost_breakdown = {
            'Nguyên vật liệu (CP01)': df['CP Nguyên vật liệu'].sum(),
            'Nhân công (CP02)': df['CP Nhân công'].sum(),
            'Dịch vụ mua ngoài (CP05)': df['CP Dịch vụ mua ngoài'].sum(),
            'Khác': df['Tổng Chi phí'].sum() - df['CP Nguyên vật liệu'].sum() - df['CP Nhân công'].sum() - df['CP Dịch vụ mua ngoài'].sum()
        }
        fig_cost_pie = px.pie(
            names=list(cost_breakdown.keys()), 
            values=list(cost_breakdown.values()),
            hole=0.4
        )
        st.plotly_chart(fig_cost_pie, use_container_width=True)

# --- TAB 4: NHÂN SỰ ---
with tab4:
    st.header("Phân tích Nhân sự")
    
    # Biểu đồ 2 trục Y (Dual Y-axis) cho Quỹ lương (Tổng) và Thu nhập bình quân
    fig_hr = go.Figure()
    
    # Cột Quỹ lương
    fig_hr.add_trace(
        go.Bar(
            x=df['Tháng'],
            y=df['QL'],
            name="Tổng quỹ lương (QL)",
            marker_color='royalblue'
        )
    )
    
    # Đường Thu nhập bình quân
    fig_hr.add_trace(
        go.Scatter(
            x=df['Tháng'],
            y=df['TN'],
            name="Thu nhập bình quân (TN)",
            mode='lines+markers',
            marker_color='darkorange',
            yaxis="y2"
        )
    )
    
    fig_hr.update_layout(
        title="Xu hướng Quỹ lương và Thu nhập bình quân",
        yaxis=dict(title="Quỹ lương (Trđ)"),
        yaxis2=dict(
            title="Thu nhập bình quân (Trđ/Người)",
            overlaying="y",
            side="right"
        ),
        legend=dict(x=0.01, y=0.99)
    )
    
    st.plotly_chart(fig_hr, use_container_width=True)
