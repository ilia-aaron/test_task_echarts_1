// Initialize the echarts instance based on the prepared dom
var myChart = echarts.init(document.getElementById("main"));

const groupsByName = Object.groupBy(chartData, ({ name }) => name);
const groupsByPeriod = Object.groupBy(chartData, ({ period }) => period);
const periods = Object.keys(groupsByPeriod);

const baseColor = "#002033";
const colors = ["#0078D2", "#56B9F2", "#00724C", "#22C38E"];

// Определяем стек (группу слева или справа) для каждой серии (первое слово: "В" или "Вне")
const getStackKey = (name) => name.split(" ")[0];

// Утилита: группировка элементов по стеку с подсчётом суммы
const groupByStack = (items, getKey, getValue) => {
  const stacks = {};
  let grandTotal = 0;
  items.forEach((item) => {
    const key = getKey(item);
    if (!stacks[key]) {
      stacks[key] = { items: [], total: 0 };
    }
    stacks[key].items.push(item);
    const val = getValue(item);
    stacks[key].total += val;
    grandTotal += val;
  });
  return { stacks, grandTotal };
};

const seriesNames = Object.keys(groupsByName);

// Series по активным легендам
const buildSeries = (selected) => {
  // Определяем видимые серии (имена)
  const visibleNames =
    selected === null
      ? seriesNames
      : seriesNames.filter((name) => selected[name] !== false);

  // Находим верхнюю видимую серию в каждом стеке для того что бы потом отображать значение только на ней
  const topVisibleInStack = {};
  visibleNames.forEach((name) => {
    const stackKey = getStackKey(name);
    topVisibleInStack[stackKey] = name;
  });
  const topSet = new Set(Object.values(topVisibleInStack));

  // Вычисляем сумму значений в стеке только из видимых серий
  const stackTotals = {};
  periods.forEach((period) => {
    const visibleItems = groupsByPeriod[period].filter(
      (item) => selected === null || selected[item.name] !== false,
    );
    const { stacks } = groupByStack(
      visibleItems,
      (item) => getStackKey(item.name),
      (item) => item.value,
    );
    stackTotals[period] = {};
    Object.keys(stacks).forEach((key) => {
      stackTotals[period][key] = stacks[key].total;
    });
  });

  return seriesNames.map((key, index) => {
    const data = groupsByName[key].map((item) => item.value);
    const stackKey = getStackKey(key);
    const isTop = topSet.has(key);

    const label = {
      show: isTop,
      position: "top",
      color: baseColor,
      fontWeight: "bold",
      formatter: function (params) {
        const period = periods[params.dataIndex];
        return stackTotals[period][stackKey] || "";
      },
    };

    return {
      name: key,
      type: "bar",
      stack: stackKey,
      barWidth: 30,
      itemStyle: {
        color: colors[index],
      },
      data,
      label: label,
      emphasis: {
        label: label,
      },
    };
  });
};

const stackLabels = {};

const formatTooltip = (params) => {
  if (!params || params.length === 0) return "";

  const period = params[0].axisValueLabel;

  // Группируем серии по стекам
  const { stacks, grandTotal } = groupByStack(
    params,
    (item) => getStackKey(item.seriesName),
    (item) => item.value,
  );

  // Заполняем названия групп для отображения
  Object.keys(stacks).forEach((stackKey) => {
    if (!stackLabels[stackKey]) {
      const firstItem = stacks[stackKey].items[0];
      stackLabels[stackKey] = firstItem.seriesName
        .split(" ")
        .slice(0, 2)
        .join(" ");
    }
  });

  let html = `
    <div style="font-size:14px;color:${baseColor};min-width:220px;">
        <div style="font-weight:bold;margin-bottom:8px;">${period}</div>`;

  Object.keys(stacks).forEach((stackKey) => {
    const group = stacks[stackKey];
    const pct =
      grandTotal > 0 ? Math.round((group.total / grandTotal) * 100) : 0;
    const label = stackLabels[stackKey] || stackKey;

    // Заголовок группы: название, процент, сумма
    html += `
        <div style="font-weight:bold;margin-top:6px;display:flex;justify-content:space-between;">
            <span>${label}</span>
            <span style="margin-left:12px;">${pct}% | ${group.total} шт.</span>
        </div>`;

    // Элементы группы
    group.items.forEach((item) => {
      html += `
        <div style="display:flex;justify-content:space-between;align-items:center;margin:2px 0 2px 4px;">
            <span>
                <span style="display:inline-block;width:8px;height:8px;border-radius:50%;background:${item.color};margin-right:6px;"></span>
                ${item.seriesName}
            </span>
            <span style="margin-left:16px;font-weight:bold;">${item.value} шт.</span>
        </div>`;
    });
  });

  html += `</div>`;
  return html;
};

// Конфигурация чарта
const option = {
  tooltip: {
    trigger: "axis",
    axisPointer: {
      type: "shadow",
    },
    formatter: formatTooltip,
  },
  legend: {
    data: Object.keys(groupsByName),
    bottom: 0,
    icon: "circle",
    itemGap: 20,
    textStyle: {
      color: baseColor,
    },
  },
  grid: {
    left: "3%",
    right: "4%",
    bottom: "10%",
    containLabel: true,
    borderColor: "transparent",
  },
  xAxis: {
    type: "category",
    data: Object.keys(groupsByPeriod),
    axisTick: {
      show: false,
    },
    axisLine: {
      lineStyle: {
        color: "#ddd",
      },
    },
    axisLabel: {
      color: baseColor,
    },
  },
  yAxis: {
    type: "value",
    min: 0,
    max: 1500,
    interval: 300,
    axisLabel: {
      color: baseColor,
    },
    splitLine: {
      lineStyle: {
        type: "solid",
        color: "#eee",
      },
    },
  },
  series: buildSeries(null),
};

myChart.setOption(option);

// Обновлние датасета после изменения легенды
myChart.on("legendselectchanged", function (params) {
  myChart.setOption({
    series: buildSeries(params.selected),
  });
});
