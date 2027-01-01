// Copyright (C) 2026 David Dalcu. Part of super-real, AGPL-3.0 with a credit clause, see NOTICE.
// Creates a render pipeline from a plain description, which can also be sent to a worker.
export function compile(device, { label, code, layouts, entry, buffers, targets, constants, ...state }) {
  const module = device.createShaderModule({ label, code });
  return device.createRenderPipelineAsync({
    label,
    layout: device.createPipelineLayout({ bindGroupLayouts: layouts.map(entries => device.createBindGroupLayout({ entries })) }),
    vertex: { module, constants, entryPoint: 'vs', buffers },
    fragment: targets && { module, constants, entryPoint: entry, targets },
    ...state,
  });
}
