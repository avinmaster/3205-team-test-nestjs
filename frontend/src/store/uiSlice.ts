import { createSlice, type PayloadAction } from '@reduxjs/toolkit';

interface UiState {
  activeJobId: string | null;
}

const initialState: UiState = {
  activeJobId: null,
};

const uiSlice = createSlice({
  name: 'ui',
  initialState,
  reducers: {
    setActiveJobId(state, action: PayloadAction<string | null>) {
      state.activeJobId = action.payload;
    },
  },
});

export const { setActiveJobId } = uiSlice.actions;
export default uiSlice.reducer;
