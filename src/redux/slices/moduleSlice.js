import { createSlice } from "@reduxjs/toolkit";

const moduleSlice = createSlice({
  name: "module",
  initialState: {
    selectedModule: null,
  },
  reducers: {
    setSelectedModule: (state, action) => {
      state.selectedModule = action.payload;
    },
  },
});

export const { setSelectedModule } = moduleSlice.actions;
export default moduleSlice.reducer;
