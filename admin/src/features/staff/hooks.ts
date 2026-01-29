import { useQuery } from "@tanstack/react-query";
import { fetchStaff } from "./api";

export function useStaffList() {
  return useQuery({ queryKey: ["admin-staff"], queryFn: fetchStaff });
}
