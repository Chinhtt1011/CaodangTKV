import { Code2, Copy, Check } from 'lucide-react';
import { useState } from 'react';

const csharpScript = `using System;
using System.Collections.Generic;
using System.Linq;
using System.Threading.Tasks;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace SchoolDataWarehouse.API
{
    // ==========================================
    // 1. ENTITIES (Ánh xạ Database)
    // ==========================================
    public class DmChiTieu
    {
        public string Code { get; set; }
        public string TenChiTieu { get; set; }
        public string DonViTinh { get; set; }
        public string ParentCode { get; set; }
        // Navigation properties cho Entity Framework
        public List<DmChiTieu> Children { get; set; } = new();
    }

    public class ThucHienThang
    {
        public int Nam { get; set; }
        public int Thang { get; set; }
        public string Code { get; set; }
        public decimal GiaTriPhatSinh { get; set; }
    }

    public class KeHoachNam
    {
        public int Nam { get; set; }
        public string Code { get; set; }
        public decimal GiaTriKeHoach { get; set; }
    }

    // ==========================================
    // 2. DTOs (Data Transfer Objects)
    // ==========================================
    public class ChiTieuReportDto
    {
        public string Code { get; set; }
        public string TenChiTieu { get; set; }
        public string DonViTinh { get; set; }
        
        public decimal KeHoachNam { get; set; }
        
        // Phát sinh trong tháng đang xem
        public decimal PhatSinhThang { get; set; }
        
        // Các chỉ số Lũy kế tự động tính toán
        public decimal LuyKeThang { get; set; }
        public decimal LuyKeQuy { get; set; }
        public decimal LuyKe6Thang { get; set; }
        public decimal LuyKe9Thang { get; set; }
        public decimal LuyKeNam { get; set; }
        
        // Tỷ lệ % hoàn thành kế hoạch
        public decimal TyLeHoanThanhKH => KeHoachNam > 0 ? Math.Round((LuyKeNam / KeHoachNam) * 100, 2) : 0;
        
        public List<ChiTieuReportDto> Children { get; set; } = new();
    }

    // ==========================================
    // 3. SERVICE TÍNH TOÁN (CORE ALGORITHM)
    // Tuân thủ nguyên tắc: Tính từ lá, cộng dồn lên cha
    // ==========================================
    public interface IReportService
    {
        Task<List<ChiTieuReportDto>> GetDashboardReportAsync(int nam, int thang);
    }

    public class ReportService : IReportService
    {
        private readonly ApplicationDbContext _context;

        public ReportService(ApplicationDbContext context)
        {
            _context = context;
        }

        public async Task<List<ChiTieuReportDto>> GetDashboardReportAsync(int nam, int thang)
        {
            // 1. Fetch toàn bộ danh mục chỉ tiêu
            var allChiTieus = await _context.DmChiTieus.AsNoTracking().ToListAsync();
            
            // 2. Fetch dữ liệu kế hoạch và thực hiện của năm hiện tại
            var plans = await _context.KeHoachNams.Where(x => x.Nam == nam).AsNoTracking().ToListAsync();
            var actuals = await _context.Thangs.Where(x => x.Nam == nam).AsNoTracking().ToListAsync();

            // 3. Xây dựng cây phân cấp (Tree) và tính lũy kế cho các node Lá
            var rootNodes = BuildTreeAndCalculateLeaves(allChiTieus, plans, actuals, nam, thang, null);

            // 4. Tính toán cộng dồn (Roll-up) từ dưới lá lên bằng Đệ quy (Post-order traversal)
            foreach (var root in rootNodes)
            {
                CalculateRollupBottomUp(root);
            }

            return rootNodes;
        }

        private List<ChiTieuReportDto> BuildTreeAndCalculateLeaves(
            List<DmChiTieu> allChiTieus, 
            List<KeHoachNam> plans, 
            List<ThucHienThang> actuals, 
            int currentYear, 
            int currentMonth, 
            string parentCode)
        {
            var nodes = allChiTieus.Where(x => x.ParentCode == parentCode).Select(c => 
            {
                var dto = new ChiTieuReportDto
                {
                    Code = c.Code,
                    TenChiTieu = c.TenChiTieu,
                    DonViTinh = c.DonViTinh
                };

                // Đệ quy lấy các node con
                dto.Children = BuildTreeAndCalculateLeaves(allChiTieus, plans, actuals, currentYear, currentMonth, c.Code);

                // Nếu là Node Lá (không có con), thực hiện gán và tính toán lũy kế từ DB
                if (!dto.Children.Any())
                {
                    // Lấy Kế hoạch
                    var kh = plans.FirstOrDefault(p => p.Code == c.Code);
                    dto.KeHoachNam = kh?.GiaTriKeHoach ?? 0;

                    // Lấy các phát sinh của mã này
                    var phatSinhCuaMa = actuals.Where(a => a.Code == c.Code).ToList();
                    
                    // Tính Phát sinh của tháng hiện tại
                    dto.PhatSinhThang = phatSinhCuaMa.FirstOrDefault(a => a.Thang == currentMonth)?.GiaTriPhatSinh ?? 0;
                    
                    // Lũy kế đến tháng hiện tại (Từ Tháng 1 -> Tháng N)
                    dto.LuyKeThang = phatSinhCuaMa.Where(a => a.Thang <= currentMonth).Sum(a => a.GiaTriPhatSinh);
                    
                    // Lũy kế Quý (Dựa vào tháng hiện tại thuộc quý nào: Q1: 1-3, Q2: 4-6, Q3: 7-9, Q4: 10-12)
                    int currentQuarter = (currentMonth - 1) / 3 + 1;
                    int startMonthOfQuarter = (currentQuarter - 1) * 3 + 1;
                    int endMonthOfQuarter = startMonthOfQuarter + 2;
                    
                    dto.LuyKeQuy = phatSinhCuaMa
                        .Where(a => a.Thang >= startMonthOfQuarter && a.Thang <= Math.Min(currentMonth, endMonthOfQuarter))
                        .Sum(a => a.GiaTriPhatSinh);

                    // Lũy kế 6 tháng (Tháng 1 -> 6)
                    dto.LuyKe6Thang = phatSinhCuaMa.Where(a => a.Thang <= 6 && a.Thang <= currentMonth).Sum(a => a.GiaTriPhatSinh);
                    
                    // Lũy kế 9 tháng (Tháng 1 -> 9)
                    dto.LuyKe9Thang = phatSinhCuaMa.Where(a => a.Thang <= 9 && a.Thang <= currentMonth).Sum(a => a.GiaTriPhatSinh);
                    
                    // Lũy kế cả năm
                    dto.LuyKeNam = dto.LuyKeThang; // Tương đương lũy kế đến tháng hiện tại trong năm đó
                }

                return dto;
            }).ToList();

            return nodes;
        }

        // Thuật toán Đệ quy Cộng dồn (Roll-up Bottom-Up)
        private void CalculateRollupBottomUp(ChiTieuReportDto node)
        {
            // Nếu là node lá thì bỏ qua vì đã được tính ở bước BuildTree
            if (node.Children == null || !node.Children.Any()) return;

            // 1. Gọi đệ quy đi xuống sâu nhất (các node con) trước khi cộng
            foreach (var child in node.Children)
            {
                CalculateRollupBottomUp(child);
            }

            // 2. Sau khi các node con đã tính xong, node cha sẽ tự động bằng tổng các node con trực tiếp
            node.KeHoachNam = node.Children.Sum(c => c.KeHoachNam);
            node.PhatSinhThang = node.Children.Sum(c => c.PhatSinhThang);
            node.LuyKeThang = node.Children.Sum(c => c.LuyKeThang);
            node.LuyKeQuy = node.Children.Sum(c => c.LuyKeQuy);
            node.LuyKe6Thang = node.Children.Sum(c => c.LuyKe6Thang);
            node.LuyKe9Thang = node.Children.Sum(c => c.LuyKe9Thang);
            node.LuyKeNam = node.Children.Sum(c => c.LuyKeNam);
        }
    }

    // ==========================================
    // 4. CONTROLLER (REST API cung cấp dữ liệu cho Dashboard)
    // ==========================================
    [ApiController]
    [Route("api/[controller]")]
    public class ReportsController : ControllerBase
    {
        private readonly IReportService _reportService;

        public ReportsController(IReportService reportService)
        {
            _reportService = reportService;
        }

        /// <summary>
        /// Lấy toàn bộ dữ liệu Cây Chỉ Tiêu đã được tính lũy kế cho Dashboard
        /// GET: api/reports/dashboard?nam=2024&thang=8
        /// </summary>
        [HttpGet("dashboard")]
        public async Task<IActionResult> GetDashboardData([FromQuery] int nam, [FromQuery] int thang)
        {
            try
            {
                // Validate
                if (thang < 1 || thang > 12) return BadRequest("Tháng không hợp lệ.");
                if (nam < 2000 || nam > 2100) return BadRequest("Năm không hợp lệ.");

                // Xử lý logic
                var reportData = await _reportService.GetDashboardReportAsync(nam, thang);
                
                // Trả về JSON cho Frontend
                return Ok(new {
                    Success = true,
                    Data = reportData,
                    Meta = new { 
                        Nam = nam, 
                        Thang = thang, 
                        Timestamp = DateTime.UtcNow 
                    }
                });
            }
            catch (Exception ex)
            {
                // Ghi log hệ thống tại đây...
                return StatusCode(500, new { 
                    Success = false, 
                    Message = "Đã xảy ra lỗi trong quá trình tổng hợp dữ liệu.",
                    Error = ex.Message 
                });
            }
        }
    }
}
`;

export default function BackendApi() {
    const [copied, setCopied] = useState(false);

    const handleCopy = () => {
        navigator.clipboard.writeText(csharpScript);
        setCopied(true);
        setTimeout(() => setCopied(false), 2000);
    };

    return (
        <div className="flex-1 flex flex-col h-full bg-slate-900 rounded-2xl overflow-hidden border border-slate-800 shadow-xl max-h-full">
            <div className="flex justify-between items-center bg-slate-800 px-6 py-4 border-b border-slate-700 shrink-0">
                <div className="flex items-center gap-3">
                    <Code2 className="w-5 h-5 text-emerald-400" />
                    <div>
                        <h2 className="text-white font-bold text-lg">Backend API & Core Algorithm</h2>
                        <p className="text-[10px] text-slate-400 font-mono uppercase tracking-widest mt-0.5">C# ASP.NET Core 8.0</p>
                    </div>
                </div>
                <button 
                    onClick={handleCopy}
                    className="flex items-center gap-2 bg-slate-700 hover:bg-slate-600 text-slate-200 px-4 py-2 rounded-lg text-sm font-medium transition-colors cursor-pointer"
                >
                    {copied ? <Check className="w-4 h-4 text-green-400" /> : <Copy className="w-4 h-4" />}
                    {copied ? 'Copied!' : 'Copy C# Code'}
                </button>
            </div>
            <div className="flex-1 p-6 overflow-auto">
                <pre className="text-sm font-mono text-slate-300 whitespace-pre-wrap leading-relaxed">
                    <code>{csharpScript}</code>
                </pre>
            </div>
        </div>
    );
}
