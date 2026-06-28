import React, { useState, useMemo } from 'react';
import { Table, Save, Send, CheckCircle, Lock, UserCog, Building2, Filter, Download, Upload, FileSpreadsheet, Plus, AlertCircle, Calendar, X, ChevronRight, ChevronDown } from 'lucide-react';
import { initialMockData, DataItem } from '../data/mockData';

const AVAILABLE_MONTHS = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12];
const AVAILABLE_YEARS = [2024, 2025, 2026, 2027, 2028, 2029, 2030];

type Role = 'Staff' | 'Manager' | 'VicePrincipal';
type Department = 'All' | 'Phòng Tuyển sinh' | 'Phòng Đào tạo' | 'Phòng Sát hạch' | 'Phòng Tài chính (Doanh thu)' | 'Phòng Tài chính (Chi phí)' | 'Phòng Nhân sự';

interface DataEntryProps {
  onDataImported?: () => void;
  allData: DataItem[];
  setAllData: React.Dispatch<React.SetStateAction<DataItem[]>>;
}

export default function DataEntry({ onDataImported, allData, setAllData }: DataEntryProps) {
  const [role, setRole] = useState<Role>('Staff');
  const [department, setDepartment] = useState<Department>('Phòng Tuyển sinh');
  const [selectedForm, setSelectedForm] = useState<string>('All');
  const [periodType, setPeriodType] = useState<'Tháng' | 'Quý' | 'Năm'>('Tháng');
  const [currentMonth, setCurrentMonth] = useState<number>(new Date().getMonth() + 1);
  const [currentQuarter, setCurrentQuarter] = useState<number>(Math.ceil((new Date().getMonth() + 1) / 3));
  const [currentYear, setCurrentYear] = useState<number>(new Date().getFullYear());
  
  const currentPeriod = useMemo(() => {
    if (periodType === 'Tháng') return `Tháng ${currentMonth}/${currentYear}`;
    if (periodType === 'Quý') return `Quý ${currentQuarter}/${currentYear}`;
    return `Năm ${currentYear}`;
  }, [periodType, currentMonth, currentQuarter, currentYear]);

  const [showAddModal, setShowAddModal] = useState(false);
  const [expandedRows, setExpandedRows] = useState<Set<string>>(new Set(initialMockData.map(d => d.code)));
  
  const currentPeriodData = useMemo(() => {
    if (periodType === 'Tháng') {
      const existing = allData.filter(d => d.period === currentPeriod);
      if (existing.length > 0) return existing;
      return initialMockData.map(d => ({ ...d, period: currentPeriod, actual: 0, plan: 0 }));
    }

    // For Quý and Năm, we aggregate data from the corresponding months
    const targetMonths = periodType === 'Quý' 
      ? [currentQuarter * 3 - 2, currentQuarter * 3 - 1, currentQuarter * 3]
      : [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12];
    
    const targetPeriods = targetMonths.map(m => `Tháng ${m}/${currentYear}`);
    
    // Create a map to accumulate values
    const aggregatedMap = new Map<string, DataItem>();
    
    // Initialize with empty base data
    initialMockData.forEach(d => {
      aggregatedMap.set(d.code, { ...d, period: currentPeriod, actual: 0, plan: 0 });
    });

    // Add values from all available data in target periods
    allData.forEach(d => {
      if (d.period && targetPeriods.includes(d.period)) {
        const item = aggregatedMap.get(d.code);
        if (item) {
          item.actual += d.actual || 0;
          item.plan += d.plan || 0;
        } else {
           // For dynamically added items
           aggregatedMap.set(d.code, { ...d, period: currentPeriod });
        }
      }
    });

    return Array.from(aggregatedMap.values());
  }, [allData, currentPeriod, periodType, currentQuarter, currentYear]);

  const data = currentPeriodData;
  const [newItem, setNewItem] = useState({ code: '', name: '', date: '', actual: '' });
  const [errors, setErrors] = useState<Record<string, string>>({});

  const departmentForms: Record<string, { code: string, name: string }[]> = useMemo(() => ({
    'Phòng Tuyển sinh': [
      { code: 'TS01', name: 'Tuyển sinh hệ A (Nghề MHL)' },
      { code: 'TS02', name: 'Tuyển sinh liên thông hệ A' },
      { code: 'TS03', name: 'Tuyển sinh hệ B, ngắn hạn' },
      { code: 'TS04', name: 'Tuyển sinh lái xe' },
      { code: 'TS05', name: 'Tuyển sinh LKĐT ĐH' },
    ],
    'Phòng Đào tạo': [
      { code: 'ĐT01', name: 'Đã mở lớp' },
      { code: 'ĐT02', name: 'Chưa mở lớp' },
      { code: 'ĐT03', name: 'Đạt tốt nghiệp (Lần 1)' },
      { code: 'ĐT04', name: 'Không đạt tốt nghiệp L1' },
      { code: 'XT', name: 'Xoá tên/thôi học' },
    ],
    'Phòng Sát hạch': [
      { code: 'SH01', name: 'Sát hạch lái xe ô tô' },
      { code: 'SH02', name: 'Sát hạch mô tô A1' },
      { code: 'SH03', name: 'Đánh giá Kỹ năng nghề' },
    ],
    'Phòng Tài chính (Doanh thu)': [
      { code: 'DT01', name: 'Doanh thu hệ A' },
      { code: 'DT02', name: 'Doanh thu ĐT hệ B dài hạn' },
      { code: 'DT03', name: 'Doanh thu ĐT ngắn hạn' },
      { code: 'DT04', name: 'Doanh thu đào tạo lái xe CGĐB' },
      { code: 'DT05', name: 'Doanh thu ôn luyện SH lái xe CGĐB' },
      { code: 'DT06', name: 'Doanh thu Đánh giá KNN' },
      { code: 'DT07', name: 'Doanh thu liên kết ĐT Đại học' },
      { code: 'DT08', name: 'Doanh thu dịch vụ khác' },
    ],
    'Phòng Tài chính (Chi phí)': [
      { code: 'CP01', name: 'CP nguyên nhiên vật liệu' },
      { code: 'CP02', name: 'CP nhân công' },
      { code: 'CP03', name: 'Các khoản phải đóng góp (23,5%)' },
      { code: 'CP04', name: 'Khấu hao TSCĐ' },
      { code: 'CP05', name: 'CP dịch vụ mua ngoài' },
      { code: 'CP06', name: 'CP khác bằng tiền' },
      { code: 'LN01', name: 'Lợi nhuận trước thuế' },
      { code: 'TH', name: 'Thuế TNDN phải nộp' },
    ],
    'Phòng Nhân sự': [
      { code: 'LĐ01', name: 'Lao động có mặt' },
      { code: 'LĐ02', name: 'Lao động bình quân' },
      { code: 'QL', name: 'Tổng Quỹ lương' },
      { code: 'TN', name: 'Thu nhập BQ' },
    ]
  }), []);

  const computedData = useMemo(() => {
    // Create a deep copy to mutate safely
    const items = JSON.parse(JSON.stringify(data)) as DataItem[];
    
    // Group by parentCode
    const childrenMap = new Map<string, DataItem[]>();
    items.forEach(item => {
      if (item.parentCode) {
        if (!childrenMap.has(item.parentCode)) childrenMap.set(item.parentCode, []);
        childrenMap.get(item.parentCode)!.push(item);
      }
    });

    // Bottom-up calculation
    const maxLevel = Math.max(...items.map(i => i.level || 1));
    for (let lvl = maxLevel - 1; lvl >= 1; lvl--) {
      items.filter(i => i.level === lvl).forEach(parent => {
        const children = childrenMap.get(parent.code);
        if (children && children.length > 0) {
          parent.plan = children.reduce((sum, child) => sum + (Number(child.plan) || 0), 0);
          parent.actual = children.reduce((sum, child) => sum + (Number(child.actual) || 0), 0);
        }
      });
    }
    return items;
  }, [data]);

  const filteredData = useMemo(() => {
    // If department is "All", show everything.
    // If not, we want to show items that belong to the department, PLUS their parents (so the tree is visible).
    if (department === 'All') return computedData;
    
    const validCodes = new Set<string>();
    
    // Bottom-up pass to find all valid nodes and their parents
    computedData.forEach(item => {
      if (item.department === department) {
        let matchesForm = true;
        if (selectedForm !== 'All') {
          matchesForm = item.code.startsWith(selectedForm);
        }
        
        if (matchesForm) {
          validCodes.add(item.code);
          let current = item;
          while (current.parentCode) {
            validCodes.add(current.parentCode);
            const parent = computedData.find(d => d.code === current.parentCode);
            if (parent) {
              current = parent;
            } else {
              break;
            }
          }
        }
      }
    });

    return computedData.filter(item => validCodes.has(item.code));
  }, [computedData, department, selectedForm]);

  const toggleRow = (code: string) => {
    const newExpanded = new Set(expandedRows);
    if (newExpanded.has(code)) {
      newExpanded.delete(code);
    } else {
      newExpanded.add(code);
    }
    setExpandedRows(newExpanded);
  };

  const handleValueChange = (code: string, value: string) => {
    setAllData(prev => {
      const hasPeriod = prev.some(d => d.period === currentPeriod);
      let newData = [...prev];
      if (!hasPeriod) {
         newData = [...newData, ...initialMockData.map(d => ({ ...d, period: currentPeriod, actual: 0, plan: 0 }))];
      }
      return newData.map(item => {
        if (item.code === code && item.period === currentPeriod) {
          return { ...item, actual: Number(value) };
        }
        return item;
      });
    });
  };

  const handlePlanChange = (code: string, value: string) => {
    setAllData(prev => {
      const hasPeriod = prev.some(d => d.period === currentPeriod);
      let newData = [...prev];
      if (!hasPeriod) {
         newData = [...newData, ...initialMockData.map(d => ({ ...d, period: currentPeriod, actual: 0, plan: 0 }))];
      }
      return newData.map(item => {
        if (item.code === code && item.period === currentPeriod) {
          return { ...item, plan: Number(value) };
        }
        return item;
      });
    });
  };

  const [suggestions, setSuggestions] = useState<{ [key: string]: string }>({});

  const validateNewItem = (field: string, value: string) => {
    const newErrors = { ...errors };
    const newSuggestions = { ...suggestions };

    if (field === 'code') {
      if (!value) newErrors.code = 'Mã không được để trống';
      else if (value.length > 8) newErrors.code = 'Mã không được vượt quá 8 ký tự';
      else if (data.some(d => d.code === value.toUpperCase())) {
        newErrors.code = 'Lỗi: Mã này đã tồn tại trong hệ thống (Duplicate ID)';
        delete newSuggestions.code;
      }
      else {
        delete newErrors.code;
        if (value !== value.toUpperCase()) {
          newSuggestions.code = value.toUpperCase();
        } else {
          delete newSuggestions.code;
        }
      }
    }
    if (field === 'date') {
      const dateRegex = /^\d{4}-\d{2}-\d{2}$/;
      if (!value) {
        newErrors.date = 'Ngày không được để trống';
        delete newSuggestions.date;
      }
      else if (!dateRegex.test(value) || isNaN(Date.parse(value))) {
        newErrors.date = 'Lỗi: Sai định dạng ngày (YYYY-MM-DD)';
        
        // Attempt to auto-correct DD/MM/YYYY or D/M/YYYY
        const parts = value.split(/[-/.]/);
        if (parts.length === 3) {
          let y = parts[2], m = parts[1], d = parts[0];
          if (y.length === 4) {
            // DD-MM-YYYY
            m = m.padStart(2, '0');
            d = d.padStart(2, '0');
            const suggestedDate = `${y}-${m}-${d}`;
            if (!isNaN(Date.parse(suggestedDate))) {
              newSuggestions.date = suggestedDate;
            } else {
              delete newSuggestions.date;
            }
          } else {
            delete newSuggestions.date;
          }
        } else {
          delete newSuggestions.date;
        }
      }
      else {
        delete newErrors.date;
        delete newSuggestions.date;
      }
    }
    if (field === 'actual') {
      if (!value || isNaN(Number(value)) || Number(value) < 0) {
        newErrors.actual = 'Giá trị phải là số dương';
      }
      else {
        delete newErrors.actual;
      }
    }
    setErrors(newErrors);
    setSuggestions(newSuggestions);
  };

  const handleNewItemChange = (field: string, value: string) => {
    setNewItem(prev => ({ ...prev, [field]: value }));
    validateNewItem(field, value);
  };

  const applySuggestion = (field: string) => {
    if (suggestions[field]) {
      const newValue = suggestions[field];
      setNewItem(prev => ({ ...prev, [field]: newValue }));
      validateNewItem(field, newValue);
    }
  };

  const handleAddNewItem = () => {
    if (Object.keys(errors).length === 0 && newItem.code && newItem.date && newItem.actual) {
      // Determine parent based on length
      let level = 1;
      let parentCode = undefined;
      if (newItem.code.length > 2) {
        parentCode = newItem.code.substring(0, newItem.code.length - 2);
        level = (newItem.code.length / 2);
      }

      const newItemData: DataItem = {
        code: newItem.code,
        name: newItem.name || 'Chỉ tiêu mới',
        unit: 'Khác',
        department: department === 'All' ? 'Phòng Tuyển sinh' : department,
        plan: 0,
        actual: Number(newItem.actual),
        status: 'Draft',
        level,
        parentCode,
        period: currentPeriod
      };
      
      setAllData(prev => {
        const hasPeriod = prev.some(d => d.period === currentPeriod);
        let newData = [...prev];
        if (!hasPeriod) {
          newData = [...newData, ...initialMockData.map(d => ({ ...d, period: currentPeriod, actual: 0 }))];
        }
        return [...newData, newItemData];
      });
      setShowAddModal(false);
      setNewItem({ code: '', name: '', date: '', actual: '' });
    }
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'Draft': return <span className="px-2 py-1 bg-slate-100 text-slate-600 rounded text-[10px] font-bold uppercase tracking-wider">Đang nhập</span>;
      case 'Pending Approval': return <span className="px-2 py-1 bg-amber-100 text-amber-700 rounded text-[10px] font-bold uppercase tracking-wider">Chờ duyệt</span>;
      case 'Approved': return <span className="px-2 py-1 bg-emerald-100 text-emerald-700 rounded text-[10px] font-bold uppercase tracking-wider">Đã duyệt</span>;
      case 'Locked': return <span className="px-2 py-1 bg-indigo-100 text-indigo-700 rounded text-[10px] font-bold uppercase tracking-wider">Đã khóa</span>;
      default: return null;
    }
  };

  const renderRows = (parentId: string | undefined = undefined, depth: number = 0) => {
    const children = filteredData.filter(item => item.parentCode === parentId);
    
    return children.map(item => {
      const hasChildren = filteredData.some(d => d.parentCode === item.code);
      const isExpanded = expandedRows.has(item.code);
      const isEditable = role === 'Staff' && item.status === 'Draft' && !hasChildren && periodType === 'Tháng';
      const isPlanEditable = role === 'VicePrincipal' && !hasChildren && periodType === 'Tháng';
      
      const paddingLeft = `${(depth * 1.5) + 1}rem`;
      
      const getRowTextStyle = (depth: number) => {
        switch (depth) {
          case 0: return 'text-blue-800 font-bold uppercase';
          case 1: return 'text-slate-900 font-bold';
          case 2: return 'text-slate-800 font-medium';
          case 3: return 'text-slate-600 italic';
          default: return 'text-slate-500';
        }
      };

      const getRowBgStyle = (depth: number) => {
        switch (depth) {
          case 0: return 'bg-blue-50/30';
          case 1: return 'bg-slate-50/50';
          default: return '';
        }
      };

      const textStyle = getRowTextStyle(depth);
      const bgStyle = getRowBgStyle(depth);
      
      return (
        <React.Fragment key={item.code}>
          <tr className={`hover:bg-slate-50 transition-colors ${bgStyle}`}>
            <td className={`px-4 py-2 text-xs font-mono font-bold ${depth === 0 ? 'text-blue-700' : 'text-slate-500'}`} style={{ paddingLeft }}>
              <div className="flex items-center gap-1">
                {hasChildren ? (
                  <button 
                    onClick={() => toggleRow(item.code)}
                    className={`p-0.5 rounded ${depth === 0 ? 'hover:bg-blue-100 text-blue-600' : 'hover:bg-slate-200 text-slate-500'}`}
                  >
                    {isExpanded ? <ChevronDown className="w-3.5 h-3.5" /> : <ChevronRight className="w-3.5 h-3.5" />}
                  </button>
                ) : (
                  <span className="w-4 h-4 inline-block"></span>
                )}
                <span>{item.code}</span>
              </div>
            </td>
            <td className={`px-4 py-2 ${textStyle}`}>
              {item.name}
            </td>
            <td className="px-4 py-2 text-slate-500 text-xs">{item.unit}</td>
            <td className="px-4 py-2 text-slate-500 text-xs font-bold">{item.department}</td>
            <td className={`px-4 py-2 text-right font-mono text-xs ${depth <= 1 ? 'font-bold' : ''} ${depth === 0 ? 'text-blue-800' : 'text-slate-600'}`}>
              {isPlanEditable ? (
                <input 
                  type="number" 
                  value={item.plan || ''}
                  onChange={(e) => handlePlanChange(item.code, e.target.value)}
                  className="w-full text-right border border-blue-300 rounded px-2 py-1 focus:outline-none focus:ring-2 focus:ring-blue-500 font-mono font-bold text-blue-700 bg-blue-50 text-xs"
                />
              ) : (
                item.plan > 0 ? item.plan.toLocaleString() : '-'
              )}
            </td>
            <td className="px-4 py-2 text-right">
              {isEditable ? (
                <input 
                  type="number" 
                  value={item.actual || ''}
                  onChange={(e) => handleValueChange(item.code, e.target.value)}
                  className="w-full text-right border border-indigo-300 rounded px-2 py-1 focus:outline-none focus:ring-2 focus:ring-indigo-500 font-mono font-bold text-indigo-700 bg-indigo-50 text-xs"
                />
              ) : (
                <span className={`font-mono text-xs ${depth <= 1 ? 'font-bold' : ''} ${depth === 0 ? 'text-blue-800' : 'text-slate-800'}`}>
                  {item.actual > 0 ? item.actual.toLocaleString() : '-'}
                </span>
              )}
            </td>
            <td className="px-4 py-2 text-center">
              {!hasChildren && getStatusBadge(item.status)}
            </td>
          </tr>
          {isExpanded && hasChildren && renderRows(item.code, depth + 1)}
        </React.Fragment>
      );
    });
  };

  return (
    <div className="flex-1 flex flex-col h-full bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
      {/* Header & Controls */}
      <div className="bg-slate-50 border-b border-slate-200 p-4 shrink-0">
        <div className="flex flex-col xl:flex-row justify-between items-start xl:items-center gap-4">
          <div>
            <h2 className="text-lg font-black text-slate-800 uppercase tracking-tight">Nhập liệu & Duyệt số liệu</h2>
            <p className="text-xs text-slate-500 font-medium mt-1">Kỳ báo cáo: {currentPeriod}</p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <div className="flex items-center gap-2 bg-white px-3 py-1.5 rounded-lg border border-slate-200 shadow-sm">
              <Calendar className="w-4 h-4 text-indigo-500" />
              <select 
                value={periodType} 
                onChange={(e) => setPeriodType(e.target.value as any)}
                className="text-sm font-bold text-slate-700 bg-transparent outline-none cursor-pointer"
              >
                <option value="Tháng">Tháng</option>
                <option value="Quý">Quý</option>
                <option value="Năm">Năm</option>
              </select>

              {periodType === 'Tháng' && (
                <>
                  <select 
                    value={currentMonth} 
                    onChange={(e) => setCurrentMonth(Number(e.target.value))}
                    className="text-sm font-bold text-indigo-700 bg-transparent outline-none cursor-pointer"
                  >
                    {AVAILABLE_MONTHS.map(month => (
                      <option key={month} value={month}>{month}</option>
                    ))}
                  </select>
                  <span className="text-sm font-medium text-slate-500">/</span>
                </>
              )}

              {periodType === 'Quý' && (
                <>
                  <select 
                    value={currentQuarter} 
                    onChange={(e) => setCurrentQuarter(Number(e.target.value))}
                    className="text-sm font-bold text-indigo-700 bg-transparent outline-none cursor-pointer"
                  >
                    {[1, 2, 3, 4].map(q => (
                      <option key={q} value={q}>{q}</option>
                    ))}
                  </select>
                  <span className="text-sm font-medium text-slate-500">/</span>
                </>
              )}

              <select 
                value={currentYear} 
                onChange={(e) => setCurrentYear(Number(e.target.value))}
                className="text-sm font-bold text-indigo-700 bg-transparent outline-none cursor-pointer"
              >
                {AVAILABLE_YEARS.map(year => (
                  <option key={year} value={year}>{year}</option>
                ))}
              </select>
            </div>

            <div className="flex items-center gap-2 bg-white px-3 py-1.5 rounded-lg border border-slate-200 shadow-sm">
              <UserCog className="w-4 h-4 text-slate-400" />
              <select 
                value={role} 
                onChange={(e) => {
                  const newRole = e.target.value as Role;
                  setRole(newRole);
                  if (newRole !== 'VicePrincipal' && department === 'All') {
                    setDepartment('Phòng Tuyển sinh');
                  }
                }}
                className="text-sm font-bold text-slate-700 bg-transparent outline-none cursor-pointer"
              >
                <option value="Staff">Nhân viên (Nhập liệu)</option>
                <option value="Manager">Trưởng đơn vị (Duyệt)</option>
                <option value="VicePrincipal">Phó Hiệu trưởng (Khóa sổ)</option>
              </select>
            </div>

            <div className="flex items-center gap-2 bg-white px-3 py-1.5 rounded-lg border border-slate-200 shadow-sm">
              <Building2 className="w-4 h-4 text-slate-400" />
              <select 
                value={department} 
                onChange={(e) => {
                  setDepartment(e.target.value as Department);
                  setSelectedForm('All');
                }}
                className="text-sm font-bold text-slate-700 bg-transparent outline-none cursor-pointer"
              >
                {role === 'VicePrincipal' && <option value="All">Tất cả phòng ban</option>}
                <option value="Phòng Tuyển sinh">Phòng Tuyển sinh</option>
                <option value="Phòng Đào tạo">Phòng Đào tạo</option>
                <option value="Phòng Sát hạch">Phòng Sát hạch</option>
                <option value="Phòng Tài chính (Doanh thu)">Phòng Tài chính (Doanh thu)</option>
                <option value="Phòng Tài chính (Chi phí)">Phòng Tài chính (Chi phí)</option>
                <option value="Phòng Nhân sự">Phòng Nhân sự</option>
              </select>
            </div>
            
            {department !== 'All' && departmentForms[department] && (
              <div className="flex items-center gap-2 bg-white px-3 py-1.5 rounded-lg border border-slate-200 shadow-sm">
                <FileSpreadsheet className="w-4 h-4 text-slate-400" />
                <select 
                  value={selectedForm} 
                  onChange={(e) => setSelectedForm(e.target.value)}
                  className="text-sm font-bold text-slate-700 bg-transparent outline-none cursor-pointer max-w-[200px] truncate"
                >
                  <option value="All">Tất cả biểu mẫu</option>
                  {departmentForms[department].map(form => (
                    <option key={form.code} value={form.code}>
                      {form.name}
                    </option>
                  ))}
                </select>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Excel Actions */}
      {role === 'Staff' && (
        <div className="bg-white border-b border-slate-200 px-4 py-3 shrink-0 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
          <div className="text-sm font-bold text-slate-700 flex items-center gap-2">
            <div className="p-1.5 bg-emerald-100 rounded-md">
              <FileSpreadsheet className="w-4 h-4 text-emerald-600" />
            </div>
            Nhập liệu nhanh
          </div>
          <div className="flex items-center gap-2">
            <button 
              onClick={() => setShowAddModal(true)}
              className="flex items-center gap-2 px-3 py-2 bg-indigo-50 border border-indigo-200 text-indigo-700 rounded-lg text-xs font-bold hover:bg-indigo-100 transition-colors shadow-sm"
            >
              <Plus className="w-4 h-4" /> Thêm chỉ tiêu
            </button>
            <button className="flex items-center gap-2 px-3 py-2 bg-white border border-slate-300 text-slate-700 rounded-lg text-xs font-bold hover:bg-slate-50 transition-colors shadow-sm">
              <Download className="w-4 h-4" /> Tải biểu mẫu
            </button>
            <label className="flex items-center gap-2 px-3 py-2 bg-emerald-50 border border-emerald-200 text-emerald-700 rounded-lg text-xs font-bold hover:bg-emerald-100 transition-colors shadow-sm cursor-pointer">
              <Upload className="w-4 h-4" /> Nhập từ Excel
              <input 
                type="file" 
                className="hidden" 
                accept=".xlsx, .xls" 
                onChange={(e) => {
                  if (e.target.files && e.target.files.length > 0) {
                    onDataImported?.();
                    // Optionally alert or show a toast message here
                  }
                }}
              />
            </label>
          </div>
        </div>
      )}

      {/* Data Table */}
      <div className="flex-1 overflow-auto p-4">
        <div className="rounded-xl border border-slate-200 overflow-hidden">
          <table className="w-full text-sm text-left">
            <thead className="text-xs text-slate-500 uppercase bg-slate-50 border-b border-slate-200 font-bold tracking-wider">
              <tr>
                <th className="px-4 py-3">Mã CT</th>
                <th className="px-4 py-3">Tên Chỉ Tiêu</th>
                <th className="px-4 py-3">Đơn Vị Tính</th>
                <th className="px-4 py-3">Phòng Ban</th>
                <th className="px-4 py-3 text-right">Kế Hoạch Năm</th>
                <th className="px-4 py-3 text-right w-40">Phát Sinh Tháng</th>
                <th className="px-4 py-3 text-center">Trạng Thái</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {renderRows()}
              {filteredData.length === 0 && (
                <tr>
                  <td colSpan={7} className="px-4 py-8 text-center text-slate-500">
                    <div className="flex flex-col items-center justify-center">
                      <Filter className="w-8 h-8 text-slate-300 mb-2" />
                      <p>Không có dữ liệu cho phòng ban này.</p>
                    </div>
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Action Bar */}
      <div className="bg-slate-50 border-t border-slate-200 p-4 shrink-0 flex justify-end gap-3">
        {role === 'Staff' && (
          <>
            <button className="flex items-center gap-2 px-4 py-2 bg-white border border-slate-300 text-slate-700 rounded-lg text-sm font-bold hover:bg-slate-50 transition-colors">
              <Save className="w-4 h-4" /> Lưu Nháp
            </button>
            <button className="flex items-center gap-2 px-4 py-2 bg-indigo-600 text-white rounded-lg text-sm font-bold hover:bg-indigo-700 transition-colors shadow-sm">
              <Send className="w-4 h-4" /> Gửi Xác Nhận
            </button>
          </>
        )}
        
        {role === 'Manager' && (
          <>
            <button className="flex items-center gap-2 px-4 py-2 bg-white border border-red-300 text-red-600 rounded-lg text-sm font-bold hover:bg-red-50 transition-colors">
              Từ chối
            </button>
            <button className="flex items-center gap-2 px-4 py-2 bg-emerald-600 text-white rounded-lg text-sm font-bold hover:bg-emerald-700 transition-colors shadow-sm">
              <CheckCircle className="w-4 h-4" /> Xác Nhận Số Liệu (Approve)
            </button>
          </>
        )}

        {role === 'VicePrincipal' && (
          <button className="flex items-center gap-2 px-6 py-2 bg-slate-900 text-white rounded-lg text-sm font-bold hover:bg-slate-800 transition-colors shadow-md">
            <Lock className="w-4 h-4" /> Khóa Sổ Kỳ Báo Cáo
          </button>
        )}
      </div>

      {/* Add New Item Modal with Auto-Correction Overlay */}
      {showAddModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-sm p-4">
          <div className="bg-white rounded-2xl shadow-xl w-full max-w-md overflow-hidden flex flex-col">
            <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between">
              <h3 className="text-lg font-black text-slate-800 flex items-center gap-2">
                <Plus className="w-5 h-5 text-indigo-600" /> Thêm chỉ tiêu mới
              </h3>
              <button 
                onClick={() => {
                  setShowAddModal(false);
                  setNewItem({ code: '', name: '', date: '', actual: '' });
                  setErrors({});
                }}
                className="p-2 text-slate-400 hover:text-slate-600 hover:bg-slate-50 rounded-lg transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            
            <div className="p-6 space-y-4">
              {/* Code */}
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Mã CT (ID)</label>
                <div className="relative">
                  <input 
                    type="text" 
                    value={newItem.code} 
                    onChange={(e) => handleNewItemChange('code', e.target.value)}
                    maxLength={8}
                    className={`w-full text-sm border rounded-lg px-3 py-2 outline-none focus:ring-2 transition-colors ${errors.code ? 'border-red-300 focus:ring-red-500/20 bg-red-50 text-red-900' : suggestions.code ? 'border-amber-300 focus:ring-amber-500/20 bg-amber-50 text-amber-900' : 'border-slate-300 focus:ring-indigo-500/20 focus:border-indigo-500'}`}
                    placeholder="VD: TS020101"
                  />
                  {errors.code && !suggestions.code && (
                    <div className="absolute right-3 top-2.5 text-red-500 group">
                      <AlertCircle className="w-4 h-4" />
                    </div>
                  )}
                  {suggestions.code && (
                    <div className="absolute right-2 top-1.5">
                      <button
                        onClick={() => applySuggestion('code')}
                        className="flex items-center gap-1 text-[10px] font-bold bg-amber-200 text-amber-800 px-2 py-1 rounded shadow-sm hover:bg-amber-300 transition-colors"
                      >
                        Sửa thành: {suggestions.code}
                      </button>
                    </div>
                  )}
                </div>
                {errors.code && <p className="text-xs text-red-600 font-medium mt-1">{errors.code}</p>}
              </div>

              {/* Name */}
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Tên chỉ tiêu</label>
                <input 
                  type="text" 
                  value={newItem.name} 
                  onChange={(e) => handleNewItemChange('name', e.target.value)}
                  className="w-full text-sm border border-slate-300 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 rounded-lg px-3 py-2 outline-none transition-colors"
                  placeholder="VD: Tuyển sinh trực tuyến"
                />
              </div>

              {/* Date */}
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Ngày phát sinh</label>
                <div className="relative">
                  <input 
                    type="text" 
                    value={newItem.date} 
                    onChange={(e) => handleNewItemChange('date', e.target.value)}
                    className={`w-full text-sm border rounded-lg px-3 py-2 outline-none focus:ring-2 transition-colors font-mono ${errors.date && !suggestions.date ? 'border-red-300 focus:ring-red-500/20 bg-red-50 text-red-900' : suggestions.date ? 'border-amber-300 focus:ring-amber-500/20 bg-amber-50 text-amber-900' : 'border-slate-300 focus:ring-indigo-500/20 focus:border-indigo-500'}`}
                    placeholder="YYYY-MM-DD"
                  />
                  {errors.date && !suggestions.date && (
                    <div className="absolute right-3 top-2.5 text-red-500 group">
                      <AlertCircle className="w-4 h-4" />
                    </div>
                  )}
                  {suggestions.date && (
                    <div className="absolute right-2 top-1.5">
                      <button
                        onClick={() => applySuggestion('date')}
                        className="flex items-center gap-1 text-[10px] font-bold bg-amber-200 text-amber-800 px-2 py-1 rounded shadow-sm hover:bg-amber-300 transition-colors"
                      >
                        Sửa thành: {suggestions.date}
                      </button>
                    </div>
                  )}
                </div>
                {errors.date && !suggestions.date && <p className="text-xs text-red-600 font-medium mt-1">{errors.date}</p>}
                {suggestions.date && <p className="text-xs text-amber-600 font-medium mt-1">Sai định dạng, gợi ý sửa lại thành <b>{suggestions.date}</b></p>}
              </div>

              {/* Actual */}
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Giá trị thực tế</label>
                <input 
                  type="number" 
                  value={newItem.actual} 
                  onChange={(e) => handleNewItemChange('actual', e.target.value)}
                  className={`w-full text-sm border rounded-lg px-3 py-2 outline-none focus:ring-2 transition-colors font-mono ${errors.actual ? 'border-red-300 focus:ring-red-500/20 bg-red-50 text-red-900' : 'border-slate-300 focus:ring-indigo-500/20 focus:border-indigo-500'}`}
                  placeholder="0"
                />
                {errors.actual && <p className="text-xs text-red-600 font-medium mt-1">{errors.actual}</p>}
              </div>
            </div>

            <div className="p-4 bg-slate-50 border-t border-slate-100 flex justify-end">
              <button 
                onClick={handleAddNewItem}
                disabled={Object.keys(errors).length > 0 || !newItem.code || !newItem.date || !newItem.actual}
                className="px-4 py-2 bg-indigo-600 disabled:bg-indigo-300 text-white rounded-lg text-sm font-bold shadow-md hover:bg-indigo-700 transition-colors"
              >
                Thêm vào danh sách
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
