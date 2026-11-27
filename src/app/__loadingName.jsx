import React from "react";
import { HashLoader } from "react-spinners";
import Backdrop from "@mui/material/Backdrop";

export default function Loading() {
  return (
    //     <Circles
    //   height="80"
    //   width="80"
    //   color="#4fa94d"
    //   ariaLabel="circles-loading"
    //   wrapperStyle={{}}
    //   wrapperClass=""
    //   visible={true}
    //   />
    <Backdrop
      sx={{ color: "#fff", zIndex: 9999999 }}
      open={false}
    >
      <HashLoader color="#36d7b7" loading={false} />
    </Backdrop>
  );
}
