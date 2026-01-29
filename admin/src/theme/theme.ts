import { createTheme } from "@mui/material";

export const theme = createTheme({
  palette: {
    mode: "light",
    primary: { main: "#ff7a45" },
    secondary: { main: "#2e2e2e" },
    background: {
      default: "#f4f4f2",
      paper: "#ffffff"
    }
  },
  shape: { borderRadius: 12 }
});
