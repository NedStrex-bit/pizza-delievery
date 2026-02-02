import { createTheme } from "@mui/material/styles";

export const theme = createTheme({
  palette: {
    mode: "light",
    primary: {
      main: "#e24c2a"
    },
    background: {
      default: "#f7f3ef"
    }
  },
  typography: {
    fontFamily: "Manrope, sans-serif"
  },
  shape: {
    borderRadius: 16
  }
});
