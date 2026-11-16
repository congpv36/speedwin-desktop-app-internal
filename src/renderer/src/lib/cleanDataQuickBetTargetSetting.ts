export const cleanDataQuickBetTargetSetting = (arr, dataUpdate, targetA, targetB) => {
  return arr.map((item) => {
    const updatedItem = {
      ...item,
      account1:
        item.check && targetA
          ? {
              ...item.account1,
              ...dataUpdate.targetA
            }
          : item.account1,
      account2:
        item.check && targetB
          ? {
              ...item.account2,
              ...dataUpdate.targetB
            }
          : item.account2
    }

    const { check, ...rest } = updatedItem
    return rest
  })
}
