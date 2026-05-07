// Function to calculate Easter Sunday for a given year
// Using the Meeus/Jones/Butcher algorithm
const calculateEaster = (year) => {
  const a = year % 19;
  const b = Math.floor(year / 100);
  const c = year % 100;
  const d = Math.floor(b / 4);
  const e = b % 4;
  const f = Math.floor((b + 8) / 25);
  const g = Math.floor((b - f + 1) / 3);
  const h = (19 * a + b - d - g + 15) % 30;
  const i = Math.floor(c / 4);
  const k = c % 4;
  const l = (32 + 2 * e + 2 * i - h - k) % 7;
  const m = Math.floor((a + 11 * h + 22 * l) / 451);
  const month = Math.floor((h + l - 7 * m + 114) / 31);
  const day = ((h + l - 7 * m + 114) % 31) + 1;
  
  return new Date(year, month - 1, day);
};

// Function to format date to YYYY-MM-DD
const formatDateToString = (date) => {
  return date.toISOString().split('T')[0];
};

// Function to get Zimbabwe holidays for a specific year
const getZimbabweHolidays = (year) => {
  const holidays = new Map();
  
  // Fixed holidays
  holidays.set(`${year}-01-01`, "New Year's Day");
  holidays.set(`${year}-02-21`, "Robert Mugabe National Youth Day");
  holidays.set(`${year}-04-18`, "Independence Day");
  holidays.set(`${year}-05-01`, "Workers' Day");
  holidays.set(`${year}-05-25`, "Africa Day");
  holidays.set(`${year}-08-12`, "Heroes' Day");
  holidays.set(`${year}-08-13`, "Defense Forces Day");
  holidays.set(`${year}-12-22`, "Unity Day");
  holidays.set(`${year}-12-25`, "Christmas Day");
  holidays.set(`${year}-12-26`, "Boxing Day");
  
  // Calculate Easter-based holidays
  const easterSunday = calculateEaster(year);
  const goodFriday = new Date(easterSunday);
  goodFriday.setDate(easterSunday.getDate() - 2);
  
  const holySaturday = new Date(easterSunday);
  holySaturday.setDate(easterSunday.getDate() - 1);
  
  const easterMonday = new Date(easterSunday);
  easterMonday.setDate(easterSunday.getDate() + 1);
  
  holidays.set(formatDateToString(goodFriday), "Good Friday");
  holidays.set(formatDateToString(holySaturday), "Holy Saturday");
  holidays.set(formatDateToString(easterSunday), "Easter Sunday");
  holidays.set(formatDateToString(easterMonday), "Easter Monday");
  
  return holidays;
};

// Function to get international holidays for a specific year
const getInternationalHolidays = (year) => {
  const holidays = new Map();
  
  holidays.set(`${year}-01-01`, "New Year's Day");
  holidays.set(`${year}-12-25`, "Christmas Day");
  
  return holidays;
};

// Cache for holidays to avoid recalculating
let holidayCache = new Map();

// Function to get all holidays for a specific year
const getHolidaysForYear = (year) => {
  if (holidayCache.has(year)) {
    return holidayCache.get(year);
  }
  
  const zimbabweHolidays = getZimbabweHolidays(year);
  const internationalHolidays = getInternationalHolidays(year);
  const allHolidays = new Map([...zimbabweHolidays, ...internationalHolidays]);
  
  holidayCache.set(year, allHolidays);
  return allHolidays;
};

// Function to check if a date is a weekend
const isWeekend = (date) => {
  const day = date.getDay();
  return day === 0 || day === 6; // 0 is Sunday, 6 is Saturday
};

// Function to check if a date is a holiday
const isHoliday = (date) => {
  const year = date.getFullYear();
  const dateStr = formatDateToString(date);
  const holidays = getHolidaysForYear(year);
  return holidays.has(dateStr);
};

// Function to get the next working day
const getNextWorkingDay = (date) => {
  const nextDay = new Date(date);
  nextDay.setDate(nextDay.getDate() + 1);
  
  while (isWeekend(nextDay) || isHoliday(nextDay)) {
    nextDay.setDate(nextDay.getDate() + 1);
  }
  
  return nextDay;
};

// Main function to calculate working days between two dates
export const calculateWorkingDays = (startDate, endDate) => {
  if (!startDate || !endDate) return 0;
  
  const start = new Date(startDate);
  const end = new Date(endDate);
  
  // Return 0 if dates are invalid
  if (isNaN(start) || isNaN(end)) return 0;
  
  // Return 0 if end date is before start date
  if (end < start) return 0;
  
  let workingDays = 0;
  let currentDate = new Date(start);
  
  // Iterate through each day
  while (currentDate <= end) {
    // Check if current date is a working day
    if (!isWeekend(currentDate) && !isHoliday(currentDate)) {
      workingDays++;
    }
    
    // Move to next day
    currentDate.setDate(currentDate.getDate() + 1);
  }
  
  return workingDays;
};

// Function to get formatted date string
export const formatDate = (date) => {
  if (!date) return '';
  const d = new Date(date);
  return formatDateToString(d);
};

// Function to validate if a date range is valid for leave requests
export const validateLeaveRequest = (startDate, endDate) => {
  const start = new Date(startDate);
  const end = new Date(endDate);
  
  if (isNaN(start) || isNaN(end)) {
    return {
      isValid: false,
      message: 'Invalid date format'
    };
  }
  
  if (end < start) {
    return {
      isValid: false,
      message: 'End date must be after start date'
    };
  }
  
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  
  if (start < today) {
    return {
      isValid: false,
      message: 'Start date cannot be in the past'
    };
  }
  
  return {
    isValid: true,
    message: ''
  };
};

// Function to get holiday name if it's a holiday
export const getHolidayName = (date) => {
  const d = new Date(date);
  const year = d.getFullYear();
  const dateStr = formatDateToString(d);
  const holidays = getHolidaysForYear(year);
  return holidays.get(dateStr) || null;
}; 