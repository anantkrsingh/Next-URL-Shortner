import { useId } from "react";
import MenuItem from "@mui/material/MenuItem";
import Select from "@mui/material/Select";

export const campaignInput = {
  bgcolor: "white",
  borderRadius: "8px",
  font: "inherit",
  fontWeight: 400,
  "& .MuiOutlinedInput-notchedOutline": { borderColor: "#d4d4d4" },
  "&.Mui-focused .MuiOutlinedInput-notchedOutline": { borderColor: "#2c5ff6" },
};

export default function CampaignSelect({
  label, labelledBy, options, value, onChange, disabled, name, className,
}: {
  /** Visible label. Omit when an outer <Field> renders it, and pass labelledBy instead. */
  label?: string;
  labelledBy?: string;
  options: [string, string][];
  value?: string;
  onChange?: (value: string) => void;
  disabled?: boolean;
  name?: string;
  className?: string;
}) {
  const ownId = useId();
  const labelId = labelledBy ?? ownId;
  return (
    <div className={className}>
      {label && <span id={labelId}>{label}</span>}
      <Select
        labelId={labelId}
        size="small"
        displayEmpty
        name={name}
        value={value}
        defaultValue={value === undefined ? "" : undefined}
        disabled={disabled}
        onChange={(event) => onChange?.(event.target.value)}
        sx={campaignInput}
        MenuProps={{
          slotProps: {
            paper: {
              sx: { mt: 0.5, borderRadius: "10px", maxHeight: 320, boxShadow: 3 },
            },
          },
        }}
      >
        {options.map(([key, text]) => (
          <MenuItem
            key={key}
            value={key}
            sx={{
              fontFamily: "inherit",
              fontSize: 14,
              whiteSpace: "normal",
              overflowWrap: "anywhere",
              "&.Mui-selected": { bgcolor: "#eef2ff", color: "#1f4cdb" },
            }}
          >
            {text}
          </MenuItem>
        ))}
      </Select>
    </div>
  );
}
