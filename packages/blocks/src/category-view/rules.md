# 分类主视图（CategoryView）设计规范

## 设计目标
实现分类页的核心交互主视图：左侧二级品类纵向导航列表与右侧三级细分类目、排序切换与单列商品卡片流的双列联动。

## 关键参数
- `subCategories`: 二级类目列表（如：推荐、新品、活鲜、虾蟹、贝类等）。
- `activeSubCategoryId`: 当前选中的二级类目 ID。
- `subTags`: 三级分类筛选胶囊（如：崇明好菜、绿叶蔬菜等）。
- `activeSubTag`: 当前激活的三级标签。
- `sort`: 排序类型，`'default'`（综合）、`'sales'`（销量）、`'price'`（价格）。
- `products`: 商品列表数据，使用 `ProductCard`（`layout="single-col"`）承接展示。

## 交互事件
- `subCategoryChange`: 点击二级分类项触发，载荷 `{ id, name }`。
- `subTagChange`: 点击三级筛选胶囊触发，载荷 `{ tag }`。
- `sortChange`: 切换排序触发，载荷 `{ sort }`。
- `productPress`: 点击商品卡片进入商详，载荷 `{ id, title }`。
- `cartAdd`: 点击加购按钮触发，载荷 `{ id, title, price }`。

## 视觉与实现对照
- 左侧导航栏宽度为 `vars.dimension['85']`，背景使用 `vars.color.bg.page`；选中项背景为白色卡片底，左边缘带品牌绿指示竖条。
- 右侧商品单列采用 `ProductCard layout="single-col"`，高度自适应，底部分割线 `vars.color.line.card`。
- 100% 消费设计变量，零写死数值。
