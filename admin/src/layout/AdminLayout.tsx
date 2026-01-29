import React from "react";
import { Link, Outlet } from "react-router-dom";
import { AppBar, Box, Drawer, List, ListItemButton, ListItemText, Toolbar, Typography } from "@mui/material";
import { useAuth } from "../auth/AuthProvider";

const drawerWidth = 240;

export function AdminLayout() {
  const { logout, user } = useAuth();

  return (
    <Box sx={{ display: "flex" }}>
      <AppBar position="fixed" color="inherit" elevation={0} sx={{ borderBottom: "1px solid #eee" }}>
        <Toolbar sx={{ justifyContent: "space-between" }}>
          <Typography variant="h6">Pizza Delivery Admin</Typography>
          <Box sx={{ display: "flex", gap: 2, alignItems: "center" }}>
            <Typography variant="body2">{user?.email}</Typography>
            <button onClick={logout} style={{ border: "none", background: "transparent", cursor: "pointer" }}>
              Выйти
            </button>
          </Box>
        </Toolbar>
      </AppBar>

      <Drawer
        variant="permanent"
        sx={{
          width: drawerWidth,
          flexShrink: 0,
          [`& .MuiDrawer-paper`]: { width: drawerWidth, boxSizing: "border-box", borderRight: "1px solid #eee" }
        }}
      >
        <Toolbar />
        <List>
          <ListItemButton component={Link} to="/dashboard">
            <ListItemText primary="Dashboard" />
          </ListItemButton>
          <ListItemButton component={Link} to="/orders">
            <ListItemText primary="Orders" />
          </ListItemButton>
          <ListItemButton component={Link} to="/orders/board">
            <ListItemText primary="Orders Board" />
          </ListItemButton>
          <ListItemButton component={Link} to="/catalog/categories">
            <ListItemText primary="Categories" />
          </ListItemButton>
          <ListItemButton component={Link} to="/catalog/products">
            <ListItemText primary="Products" />
          </ListItemButton>
          <ListItemButton component={Link} to="/promos">
            <ListItemText primary="Promos" />
          </ListItemButton>
          <ListItemButton component={Link} to="/settings">
            <ListItemText primary="Settings" />
          </ListItemButton>
          {user?.role === "admin" && (
            <ListItemButton component={Link} to="/staff">
              <ListItemText primary="Staff" />
            </ListItemButton>
          )}
        </List>
      </Drawer>

      <Box component="main" sx={{ flexGrow: 1, p: 3 }}>
        <Toolbar />
        <Outlet />
      </Box>
    </Box>
  );
}
