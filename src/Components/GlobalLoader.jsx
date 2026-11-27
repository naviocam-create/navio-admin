"use client";

import React from "react";
import { FadeLoader, HashLoader } from "react-spinners";
import Backdrop from "@mui/material/Backdrop";
import { useSelector } from "react-redux";
import { selectGlobalLoading } from "@/redux/loadingSelector";

export default function GlobalLoader() {
  const isLoading = useSelector(selectGlobalLoading);

  if (!isLoading) return null;

  return (
    <Backdrop sx={{ color: "#fff", zIndex: 9999999 }} open={isLoading}>
      <FadeLoader color="#fff" loading={isLoading} />
    </Backdrop>
  );
}
