import React from "react";
import { Box, Button, Stack, Typography } from "@mui/material";

type ErrorBoundaryState = {
  hasError: boolean;
  message?: string;
};

export class ErrorBoundary extends React.Component<{ children: React.ReactNode }, ErrorBoundaryState> {
  state: ErrorBoundaryState = { hasError: false };

  static getDerivedStateFromError(error: Error) {
    return { hasError: true, message: error.message };
  }

  componentDidCatch(error: Error, info: React.ErrorInfo) {
    console.error("Admin error boundary:", error, info);
  }

  handleReload = () => {
    window.location.reload();
  };

  render() {
    if (this.state.hasError) {
      return (
        <Box sx={{ minHeight: "100vh", display: "flex", alignItems: "center", justifyContent: "center", p: 3 }}>
          <Stack spacing={2} alignItems="center" maxWidth={420}>
            <Typography variant="h5">Что-то пошло не так</Typography>
            <Typography variant="body2" color="text.secondary" textAlign="center">
              Мы уже работаем над проблемой. Попробуйте обновить страницу или повторить действие позже.
            </Typography>
            <Button variant="contained" onClick={this.handleReload}>
              Обновить страницу
            </Button>
          </Stack>
        </Box>
      );
    }

    return this.props.children;
  }
}
