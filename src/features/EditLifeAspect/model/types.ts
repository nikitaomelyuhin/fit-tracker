/** Черновик правки аспекта: строки полей по ключу пункта и отметки этапов по ключу «пункт.этап». */
export interface EditLifeAspectForm {
  numbers: Record<string, string>
  stages: Record<string, boolean>
}
