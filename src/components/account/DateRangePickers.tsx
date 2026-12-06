"use client";

import dayjs, { type Dayjs } from "dayjs";
import { createTheme, ThemeProvider } from "@mui/material/styles";
import { AdapterDayjs } from "@mui/x-date-pickers/AdapterDayjs";
import { DatePicker } from "@mui/x-date-pickers/DatePicker";
import { LocalizationProvider } from "@mui/x-date-pickers/LocalizationProvider";

const darkPickerTheme = createTheme({
  palette: {
    mode: "dark",
    primary: {
      main: "#60a5fa",
    },
    background: {
      paper: "#0f172a",
    },
  },
  components: {
    MuiOutlinedInput: {
      styleOverrides: {
        root: {
          borderRadius: "0.75rem",
          backgroundColor: "rgba(255, 255, 255, 0.06)",
          fontSize: "0.8rem",
        },
      },
    },
  },
});

export default function DateRangePickers({
  fromDate,
  toDate,
  maxDate,
  onFromChange,
  onToChange,
}: {
  fromDate: string;
  toDate: string;
  maxDate: string;
  onFromChange: (value: string) => void;
  onToChange: (value: string) => void;
}) {
  const fromVal: Dayjs | null = fromDate ? dayjs(fromDate) : null;
  const toVal: Dayjs | null = toDate ? dayjs(toDate) : null;
  const maxVal = dayjs(maxDate);

  return (
    <ThemeProvider theme={darkPickerTheme}>
      <LocalizationProvider dateAdapter={AdapterDayjs}>
        <div className="flex flex-wrap items-center gap-3">
          <DatePicker
            label="From"
            value={fromVal}
            maxDate={toVal ?? maxVal}
            onChange={(val) => {
              if (val && val.isValid()) {
                onFromChange(val.format("YYYY-MM-DD"));
              }
            }}
            slotProps={{
              textField: { size: "small", sx: { width: 170 } },
            }}
          />
          <DatePicker
            label="To"
            value={toVal}
            minDate={fromVal ?? undefined}
            maxDate={maxVal}
            onChange={(val) => {
              if (val && val.isValid()) {
                onToChange(val.format("YYYY-MM-DD"));
              }
            }}
            slotProps={{
              textField: { size: "small", sx: { width: 170 } },
            }}
          />
        </div>
      </LocalizationProvider>
    </ThemeProvider>
  );
}
