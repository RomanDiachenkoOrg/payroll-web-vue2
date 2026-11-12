// Shared paging state for list pages backed by json-server (_page / _limit).
// The component must implement `fetch()`.
export default {
  data () {
    return {
      page: 1,
      pageSize: 10,
      total: 0,
      sortProp: null,
      sortOrder: null
    }
  },
  computed: {
    pagingParams () {
      const params = { _page: this.page, _limit: this.pageSize }
      if (this.sortProp) {
        params._sort = this.sortProp
        params._order = this.sortOrder === 'descending' ? 'desc' : 'asc'
      }
      return params
    }
  },
  methods: {
    onPageChange (page) {
      this.page = page
      this.fetch()
    },
    onPageSizeChange (size) {
      this.pageSize = size
      this.page = 1
      this.fetch()
    },
    onSortChange ({ prop, order }) {
      this.sortProp = order ? prop : null
      this.sortOrder = order
      this.page = 1
      this.fetch()
    },
    resetPage () {
      this.page = 1
    }
  }
}
