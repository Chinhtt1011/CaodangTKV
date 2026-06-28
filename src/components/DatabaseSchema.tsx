import { FileCode2, Copy, Check } from 'lucide-react';
import { useState } from 'react';

const sqlScript = `-- ==========================================================
-- KHO DỮ LIỆU ĐIỀU HÀNH TẬP TRUNG - DATABASE SCHEMA
-- Hệ quản trị: SQL Server
-- ==========================================================

-- 1. BẢNG DANH MỤC CHỈ TIÊU (DM_CHITIEU)
-- Mục đích: Quản lý cây chỉ tiêu phân cấp nhiều tầng
CREATE TABLE DM_CHITIEU (
    Code VARCHAR(50) PRIMARY KEY,
    TenChiTieu NVARCHAR(255) NOT NULL,
    DonViTinh NVARCHAR(50),
    LoaiNhom NVARCHAR(100), -- VD: Tuyển sinh, Tài chính, Lao động
    PhongBanNhapLieu NVARCHAR(100), -- VD: P.NVTS, P.KTTC
    ParentCode VARCHAR(50) NULL,
    CONSTRAINT FK_DM_CHITIEU_Parent FOREIGN KEY (ParentCode) REFERENCES DM_CHITIEU(Code)
);
GO

-- 2. BẢNG KẾ HOẠCH NĂM (KH_NAM)
-- Mục đích: Nhập duy nhất 1 lần vào đầu năm
CREATE TABLE KH_NAM (
    Nam INT NOT NULL,
    Code VARCHAR(50) NOT NULL,
    GiaTriKeHoach DECIMAL(18, 4) DEFAULT 0,
    PRIMARY KEY (Nam, Code),
    CONSTRAINT FK_KH_NAM_Code FOREIGN KEY (Code) REFERENCES DM_CHITIEU(Code)
);
GO

-- 3. BẢNG THỰC HIỆN THÁNG (THANG)
-- Mục đích: Các phòng ban nhập số liệu PHÁT SINH hàng tháng
CREATE TABLE THANG (
    Nam INT NOT NULL,
    Thang INT NOT NULL CHECK (Thang >= 1 AND Thang <= 12),
    Code VARCHAR(50) NOT NULL,
    GiaTriPhatSinh DECIMAL(18, 4) DEFAULT 0,
    TrangThai NVARCHAR(50) DEFAULT 'NhapLieu', -- NhapLieu, DaXacNhan, KhoaSo
    NguoiNhap NVARCHAR(100),
    NgayNhap DATETIME DEFAULT GETDATE(),
    PRIMARY KEY (Nam, Thang, Code),
    CONSTRAINT FK_THANG_Code FOREIGN KEY (Code) REFERENCES DM_CHITIEU(Code)
);
GO

-- ==========================================================
-- THUẬT TOÁN & LOGIC XỬ LÝ
-- ==========================================================

-- VIEW 1: Lấy cấu trúc Cây Chỉ Tiêu (Đệ quy CTE)
CREATE VIEW vw_CayChiTieu AS
WITH CTE_ChiTieu AS (
    SELECT Code, TenChiTieu, ParentCode, 0 AS Level, CAST(Code AS VARCHAR(MAX)) AS Path
    FROM DM_CHITIEU 
    WHERE ParentCode IS NULL
    
    UNION ALL
    
    SELECT c.Code, c.TenChiTieu, c.ParentCode, p.Level + 1, p.Path + '->' + c.Code
    FROM DM_CHITIEU c
    INNER JOIN CTE_ChiTieu p ON c.ParentCode = p.Code
)
SELECT * FROM CTE_ChiTieu;
GO

-- PROCEDURE: Tính Lũy Kế & Tự động Roll-up lên chỉ tiêu cha
-- Sẽ được gọi thông qua API khi cần lấy báo cáo
CREATE PROCEDURE sp_BaoCaoLuyKeThang
    @Nam INT,
    @Thang INT
AS
BEGIN
    SET NOCOUNT ON;
    
    -- Thuật toán tính toán sẽ đệ quy cộng dồn từ lá lên cha
    -- (Chi tiết triển khai sẽ ở phase tiếp theo với Backend C# ASP.NET)
    SELECT 'Logic tính toán lũy kế và roll-up sẽ được xử lý ở Tầng Backend API' AS Note;
END
GO
`;

export default function DatabaseSchema() {
    const [copied, setCopied] = useState(false);

    const handleCopy = () => {
        navigator.clipboard.writeText(sqlScript);
        setCopied(true);
        setTimeout(() => setCopied(false), 2000);
    };

    return (
        <div className="flex-1 flex flex-col h-full bg-slate-900 rounded-2xl overflow-hidden border border-slate-800 shadow-xl max-h-full">
            <div className="flex justify-between items-center bg-slate-800 px-6 py-4 border-b border-slate-700 shrink-0">
                <div className="flex items-center gap-3">
                    <FileCode2 className="w-5 h-5 text-indigo-400" />
                    <h2 className="text-white font-bold text-lg">Database Schema (SQL Server)</h2>
                </div>
                <button 
                    onClick={handleCopy}
                    className="flex items-center gap-2 bg-slate-700 hover:bg-slate-600 text-slate-200 px-4 py-2 rounded-lg text-sm font-medium transition-colors cursor-pointer"
                >
                    {copied ? <Check className="w-4 h-4 text-green-400" /> : <Copy className="w-4 h-4" />}
                    {copied ? 'Copied!' : 'Copy SQL'}
                </button>
            </div>
            <div className="flex-1 p-6 overflow-auto">
                <pre className="text-sm font-mono text-slate-300 whitespace-pre-wrap leading-relaxed">
                    <code>{sqlScript}</code>
                </pre>
            </div>
        </div>
    );
}
